import { z } from 'zod'

export const MAX_PER_PRODUCT = 10
export const MAX_CART_LINES = 100
export const PAYMENTS = ['cod', 'upi', 'card', 'wallet'] // cod, upi and card only record the choice; 'wallet' really debits the Amazon Pay balance (DEC-054)
export const TOPUP_MAX = 10000 // most rupees one top-up may add
export const WALLET_MAX = 50000 // most rupees the balance may hold after a top-up

// Most units of one product a single order may hold
export const maxQty = (product) => Math.min(MAX_PER_PRODUCT, product.stock)

// Percent off for this order line (DEC-044): the product has a coupon, it has not ended, and this shopper has not
// used it before. `used` is a Set of product ids.
export const couponFor = (product, used, now = new Date()) => (product.coupon > 0 && now < new Date(product.couponEnds) && !used.has(product.id) ? product.coupon : 0)
export const paidPrice = (product, percent) => Math.round(product.price * (1 - percent / 100))

// Promo code (DEC-053): percent of the cart total after product coupons, never more than `maxOff`.
// Returns { off } or { reason } (a message safe to show the shopper).
export const CODE_FORMAT = /^[A-Z0-9]{3,20}$/
export function codeOff(coupon, total, now = new Date()) {
  if (now >= new Date(coupon.expires)) return { reason: 'This code has expired.' }
  if (total < coupon.minOrder) return { reason: `Add items worth ₹${coupon.minOrder - total} more to use this code.` }
  return { off: Math.min(Math.floor((total * coupon.percent) / 100), coupon.maxOff) }
}

export const MAX_ADDRESSES = 10
const text = (min, max, message) => z.string().trim().min(min, message).max(max)
// One delivery address, used for saved addresses and for placing an order
export const addressBody = z.strictObject({
  fullName: text(2, 80, 'Enter your full name.'),
  phone: z.string().trim().regex(/^[6-9]\d{9}$/, 'Enter a valid 10-digit mobile number.'),
  pincode: z.string().trim().regex(/^[1-9]\d{5}$/, 'Enter a valid 6-digit pincode.'),
  line1: text(5, 150, 'Enter your address (at least 5 characters).'),
  city: text(2, 60, 'Enter your town or city.'),
  state: text(2, 60, 'Enter your state.'),
})

// Body field: a JSON number. URL param: digits only, so "1abc", "1e3" and "0x10" are rejected before any query.
export const productId = z.number().int().min(1).max(999999999)
export const paramId = z.object({ productId: z.string().regex(/^[1-9]\d{0,8}$/).transform(Number) })
