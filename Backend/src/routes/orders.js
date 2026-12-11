import { randomBytes } from 'node:crypto'
import { Router } from 'express'
import { z } from 'zod'
import { editCart, mergeLines, productsById } from '../cart.js'
import { HttpError } from '../middleware/errors.js'
import Order from '../models/Order.js'
import Product from '../models/Product.js'
import User from '../models/User.js'
import { PAYMENTS, couponFor, maxQty, paidPrice } from '../rules.js'

const text = (min, max, message) => z.string().trim().min(min, message).max(max)
const orderBody = z.strictObject({
  payment: z.enum(PAYMENTS),
  address: z.strictObject({
    fullName: text(2, 80, 'Enter your full name.'),
    phone: z.string().trim().regex(/^[6-9]\d{9}$/, 'Enter a valid 10-digit mobile number.'),
    pincode: z.string().trim().regex(/^[1-9]\d{5}$/, 'Enter a valid 6-digit pincode.'),
    line1: text(5, 150, 'Enter your address (at least 5 characters).'),
    city: text(2, 60, 'Enter your town or city.'),
    state: text(2, 60, 'Enter your state.'),
  }),
})

// Not a secret: access is checked by owner, not by knowing the id
const newOrderId = () => `OD${randomBytes(6).toString('hex').toUpperCase()}`

const publicOrder = (o) => ({ id: o.orderId, date: o.createdAt.toISOString(), items: o.items.map((i) => ({ id: i.productId, title: i.title, qty: i.qty, price: i.price, couponPercent: i.couponPercent ?? 0 })), payment: o.payment, address: o.address })

// Takes `qty` units off the stock only if enough are left. Standalone MongoDB has no transactions, so a failure
// part-way through puts back what was already taken (see placeOrder).
const takeStock = async (taken, { productId, qty }) => {
  const done = await Product.updateOne({ id: productId, stock: { $gte: qty } }, { $inc: { stock: -qty } })
  if (!done.modifiedCount) return false
  taken.push({ productId, qty })
  return true
}
const giveBack = (taken) => Promise.all(taken.map(({ productId, qty }) => Product.updateOne({ id: productId }, { $inc: { stock: qty } })))

// Products in `ids` this shopper already got a coupon for, read from their past orders
const couponsUsed = async (userId, ids) => {
  const orders = await Order.find({ user: userId, items: { $elemMatch: { productId: { $in: ids }, couponPercent: { $gt: 0 } } } }, 'items').lean()
  return new Set(orders.flatMap((o) => o.items.filter((i) => i.couponPercent > 0).map((i) => i.productId)))
}

const restoreCart = (userId, lines) => editCart(userId, (cart) => mergeLines(cart, lines))

export default function orderRoutes() {
  const router = Router()

  router.post('/', async (req, res) => {
    const { payment, address } = orderBody.parse(req.body)
    // Take the cart in one atomic step: of two simultaneous requests only one gets the items. The version bump also
    // makes a cart edit that is in flight fail and retry instead of bringing the old cart back.
    const claimed = await User.findOneAndUpdate({ _id: req.userId, 'cart.0': { $exists: true } }, { $set: { cart: [] }, $inc: { __v: 1 } }, { returnDocument: 'before' }).lean()
    if (!claimed) throw new HttpError(400, 'CART_EMPTY', 'Your cart is empty.')

    const taken = []
    try {
      const ids = claimed.cart.map((l) => l.productId)
      const [products, used] = await Promise.all([productsById(ids), couponsUsed(req.userId, ids)])
      // Prices, coupons and titles come from the server, never from the client
      const items = claimed.cart.map(({ productId, qty }) => ({ productId, qty, product: products.get(productId) }))
      if (items.some((i) => !i.product || i.qty > maxQty(i.product))) throw new HttpError(409, 'OUT_OF_STOCK', 'An item in your cart is no longer available in that quantity.')
      for (const item of items) {
        if (!(await takeStock(taken, item))) throw new HttpError(409, 'OUT_OF_STOCK', `"${item.product.title}" is no longer available in that quantity.`)
      }
      const order = await Order.create({
        orderId: newOrderId(),
        user: req.userId,
        payment,
        address,
        items: items.map(({ product, qty }) => {
          const off = couponFor(product, used)
          return { productId: product.id, title: product.title, qty, price: paidPrice(product, off), couponPercent: off }
        }),
      })
      res.status(201).json({ order: publicOrder(order) })
    } catch (err) {
      // Put back what was taken, so a refused order loses nothing
      await giveBack(taken).catch((e) => console.error('Could not restore stock:', e.message))
      await restoreCart(req.userId, claimed.cart).catch((e) => console.error('Could not restore cart:', e.message))
      throw err
    }
  })

  router.get('/', async (req, res) => res.json({ orders: (await Order.find({ user: req.userId }).sort({ createdAt: -1 }).limit(50)).map(publicOrder) }))

  // Looked up by id AND owner, so another user's order is simply "not found"
  router.get('/:id', async (req, res) => {
    const order = /^OD[0-9A-F]{12}$/.test(req.params.id) ? await Order.findOne({ orderId: req.params.id, user: req.userId }) : null
    if (!order) throw new HttpError(404, 'NOT_FOUND', 'Order not found.')
    res.json({ order: publicOrder(order) })
  })

  return router
}
