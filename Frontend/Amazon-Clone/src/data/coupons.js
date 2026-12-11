import { products } from './products'

// Sample coupons (DEC-044). The rule lives in the catalogue (`coupon`, `couponEnds` in products.js); the server charges
// the same fields from MongoDB. A coupon counts only until it ends and once per shopper per product, and `used` is the
// set of product ids this shopper already got one for.
const NONE = new Set()
export const couponLive = (p, now = Date.now()) => p.coupon > 0 && now < Date.parse(p.couponEnds)
export const couponPercent = (p, used = NONE) => (couponLive(p) && !used.has(p.id) ? p.coupon : 0)
export const couponPrice = (p, used = NONE) => Math.round(p.price * (1 - couponPercent(p, used) / 100))
export const couponProducts = products.filter((p) => couponLive(p))
