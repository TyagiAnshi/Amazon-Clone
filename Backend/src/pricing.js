import { HttpError } from './middleware/errors.js'
import Coupon from './models/Coupon.js'
import Order from './models/Order.js'
import { CODE_FORMAT, codeOff, couponFor, paidPrice } from './rules.js'

// Products in `ids` this shopper already got a coupon for, read from their past orders
export const couponsUsed = async (userId, ids) => {
  // a cancelled order does not use up the coupon
  const orders = await Order.find({ user: userId, status: { $ne: 'cancelled' }, items: { $elemMatch: { productId: { $in: ids }, couponPercent: { $gt: 0 } } } }, 'items').lean()
  return new Set(orders.flatMap((o) => o.items.filter((i) => i.couponPercent > 0).map((i) => i.productId)))
}

// Order lines with the price this shopper pays for each, after product coupons
export const priceLines = (lines, used) => lines.map(({ product, qty }) => {
  const percent = couponFor(product, used)
  return { product, qty, couponPercent: percent, price: paidPrice(product, percent) }
})
// What the shopper paid for a saved order: items after product coupons, less the promo code
export const orderTotal = (o) => o.items.reduce((sum, i) => sum + i.price * i.qty, 0) - (o.codeOff ?? 0)
export const linesTotal = (priced) => priced.reduce((sum, l) => sum + l.price * l.qty, 0)

// Checks a typed code for this shopper and total. Throws a clear message; returns the coupon and the rupees off.
export async function checkCode(raw, userId, total, now = new Date()) {
  const code = String(raw ?? '').trim().toUpperCase()
  const coupon = CODE_FORMAT.test(code) ? await Coupon.findOne({ code }).lean() : null
  if (!coupon) throw new HttpError(400, 'INVALID_COUPON', 'This code is not valid.')
  if (coupon.usedBy.some((id) => id.equals(userId))) throw new HttpError(400, 'COUPON_USED', 'You have already used this code.')
  const { off, reason } = codeOff(coupon, total, now)
  if (reason) throw new HttpError(400, 'INVALID_COUPON', reason)
  return { coupon, off }
}
