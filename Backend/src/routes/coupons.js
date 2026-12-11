import { Router } from 'express'
import { z } from 'zod'
import { productsById } from '../cart.js'
import Coupon from '../models/Coupon.js'
import User from '../models/User.js'
import { checkCode, couponsUsed, linesTotal, priceLines } from '../pricing.js'

const checkBody = z.strictObject({ code: z.string().trim().min(1).max(30) })

// Public: the codes anyone may try (demo shop). Used-by lists stay private.
export function couponListRoutes() {
  const router = Router()
  router.get('/', async (req, res) => {
    const list = await Coupon.find({ expires: { $gt: new Date() } }, { _id: 0, code: 1, percent: 1, maxOff: 1, minOrder: 1, expires: 1 }).sort({ code: 1 }).lean()
    res.json({ coupons: list })
  })
  return router
}

// Signed in: what would this code take off the cart right now? Nothing is claimed until the order is placed.
export function couponCheckRoutes() {
  const router = Router()
  router.post('/check', async (req, res) => {
    const { code } = checkBody.parse(req.body)
    const user = await User.findById(req.userId, 'cart').lean()
    const cart = user?.cart ?? []
    const products = await productsById(cart.map((l) => l.productId))
    const priced = priceLines(cart.filter((l) => products.has(l.productId)).map((l) => ({ product: products.get(l.productId), qty: l.qty })), await couponsUsed(req.userId, cart.map((l) => l.productId)))
    const total = linesTotal(priced)
    const { coupon, off } = await checkCode(code, req.userId, total)
    res.json({ code: coupon.code, percent: coupon.percent, off, total, payable: total - off })
  })
  return router
}
