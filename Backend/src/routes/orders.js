import { randomBytes } from 'node:crypto'
import { Router } from 'express'
import { z } from 'zod'
import { editCart, mergeLines, productsById } from '../cart.js'
import { HttpError } from '../middleware/errors.js'
import Coupon from '../models/Coupon.js'
import Order from '../models/Order.js'
import Product from '../models/Product.js'
import User from '../models/User.js'
import { checkCode, couponsUsed, linesTotal, orderTotal, priceLines } from '../pricing.js'
import { credit, debit, recordOrderDebit, refund } from '../wallet.js'
import { PAYMENTS, addressBody, maxQty } from '../rules.js'

const orderBody = z.strictObject({ payment: z.enum(PAYMENTS), address: addressBody, couponCode: z.string().trim().min(1).max(30).optional() })

const ORDER_ID = /^OD[0-9A-F]{12}$/

// Not a secret: access is checked by owner, not by knowing the id
const newOrderId = () => `OD${randomBytes(6).toString('hex').toUpperCase()}`

const publicOrder = (o) => ({ id: o.orderId, date: o.createdAt.toISOString(), items: o.items.map((i) => ({ id: i.productId, title: i.title, qty: i.qty, price: i.price, couponPercent: i.couponPercent ?? 0 })), payment: o.payment, couponCode: o.couponCode ?? null, codeOff: o.codeOff ?? 0, address: o.address, status: o.status ?? 'placed' })

// Takes `qty` units off the stock only if enough are left. Standalone MongoDB has no transactions, so a failure
// part-way through puts back what was already taken (see placeOrder).
const takeStock = async (taken, { productId, qty }) => {
  const done = await Product.updateOne({ id: productId, stock: { $gte: qty } }, { $inc: { stock: -qty } })
  if (!done.modifiedCount) return false
  taken.push({ productId, qty })
  return true
}
const giveBack = (taken) => Promise.all(taken.map(({ productId, qty }) => Product.updateOne({ id: productId }, { $inc: { stock: qty } })))

const restoreCart = (userId, lines) => editCart(userId, (cart) => mergeLines(cart, lines))

export default function orderRoutes() {
  const router = Router()

  router.post('/', async (req, res) => {
    const { payment, address, couponCode } = orderBody.parse(req.body)
    // Take the cart in one atomic step: of two simultaneous requests only one gets the items. The version bump also
    // makes a cart edit that is in flight fail and retry instead of bringing the old cart back.
    const claimed = await User.findOneAndUpdate({ _id: req.userId, 'cart.0': { $exists: true } }, { $set: { cart: [] }, $inc: { __v: 1 } }, { returnDocument: 'before' }).lean()
    if (!claimed) throw new HttpError(400, 'CART_EMPTY', 'Your cart is empty.')

    const taken = []
    let claimedCode = null
    let debited = 0
    try {
      const ids = claimed.cart.map((l) => l.productId)
      const [products, used] = await Promise.all([productsById(ids), couponsUsed(req.userId, ids)])
      // Prices, coupons and titles come from the server, never from the client
      const items = claimed.cart.map(({ productId, qty }) => ({ productId, qty, product: products.get(productId) }))
      if (items.some((i) => !i.product || i.qty > maxQty(i.product))) throw new HttpError(409, 'OUT_OF_STOCK', 'An item in your cart is no longer available in that quantity.')
      for (const item of items) {
        if (!(await takeStock(taken, item))) throw new HttpError(409, 'OUT_OF_STOCK', `"${item.product.title}" is no longer available in that quantity.`)
      }
      const priced = priceLines(items, used)
      let codeOff = 0
      if (couponCode) {
        const { coupon, off } = await checkCode(couponCode, req.userId, linesTotal(priced))
        // One atomic step: only the first claim by this shopper succeeds, so two tabs cannot both use the code
        const claim = await Coupon.updateOne({ _id: coupon._id, usedBy: { $ne: req.userId } }, { $push: { usedBy: req.userId } })
        if (!claim.modifiedCount) throw new HttpError(400, 'COUPON_USED', 'You have already used this code.')
        claimedCode = coupon
        codeOff = off
      }
      const payable = linesTotal(priced) - codeOff
      if (payment === 'wallet') {
        if (!(await debit(req.userId, payable))) throw new HttpError(400, 'INSUFFICIENT_BALANCE', 'Your Amazon Pay balance does not cover this order.')
        debited = payable
      }
      const order = await Order.create({
        orderId: newOrderId(),
        user: req.userId,
        payment,
        address,
        couponCode: claimedCode?.code,
        codeOff,
        items: priced.map(({ product, qty, price, couponPercent }) => ({ productId: product.id, title: product.title, qty, price, couponPercent })),
      })
      if (debited) await recordOrderDebit(req.userId, debited, order.orderId).catch((e) => console.error('Could not record wallet debit:', e.message)) // the balance is already right
      res.status(201).json({ order: publicOrder(order) })
    } catch (err) {
      // Put back what was taken, so a refused order loses nothing
      if (debited) await credit(req.userId, debited).catch((e) => console.error('Could not return wallet money:', e.message))
      if (claimedCode) await Coupon.updateOne({ _id: claimedCode._id }, { $pull: { usedBy: req.userId } }).catch((e) => console.error('Could not release code:', e.message))
      await giveBack(taken).catch((e) => console.error('Could not restore stock:', e.message))
      await restoreCart(req.userId, claimed.cart).catch((e) => console.error('Could not restore cart:', e.message))
      throw err
    }
  })

  // Cancelling is one atomic step: only the call that flips the status puts the stock back, so repeated or simultaneous
  // requests cannot restore it twice. Without transactions a crash after the flip could leave stock unrestored (DEC-035).
  router.post('/:id/cancel', async (req, res) => {
    const found = ORDER_ID.test(req.params.id) ? { orderId: req.params.id, user: req.userId } : null
    if (!found) throw new HttpError(404, 'NOT_FOUND', 'Order not found.')
    const cancelled = await Order.findOneAndUpdate({ ...found, status: { $ne: 'cancelled' } }, { $set: { status: 'cancelled', cancelledAt: new Date() } }, { returnDocument: 'after' })
    if (cancelled) {
      await giveBack(cancelled.items)
      // like a product coupon, a code from a cancelled order can be used again (DEC-053)
      if (cancelled.payment === 'wallet') await refund(req.userId, orderTotal(cancelled), cancelled.orderId)
      if (cancelled.couponCode) await Coupon.updateOne({ code: cancelled.couponCode }, { $pull: { usedBy: req.userId } })
    }
    const order = cancelled ?? (await Order.findOne(found)) // already cancelled: answer with it again
    if (!order) throw new HttpError(404, 'NOT_FOUND', 'Order not found.')
    res.json({ order: publicOrder(order) })
  })

  router.get('/', async (req, res) => res.json({ orders: (await Order.find({ user: req.userId }).sort({ createdAt: -1 }).limit(50)).map(publicOrder) }))

  // Looked up by id AND owner, so another user's order is simply "not found"
  router.get('/:id', async (req, res) => {
    const order = ORDER_ID.test(req.params.id) ? await Order.findOne({ orderId: req.params.id, user: req.userId }) : null
    if (!order) throw new HttpError(404, 'NOT_FOUND', 'Order not found.')
    res.json({ order: publicOrder(order) })
  })

  return router
}
