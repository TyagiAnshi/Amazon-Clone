import { z } from 'zod'

export const MAX_PER_PRODUCT = 10
export const MAX_CART_LINES = 100
export const PAYMENTS = ['cod', 'upi', 'card'] // only the choice is recorded; no payment is taken

// Most units of one product a single order may hold
export const maxQty = (product) => Math.min(MAX_PER_PRODUCT, product.stock)

// Percent off for this order line (DEC-044): the product has a coupon, it has not ended, and this shopper has not
// used it before. `used` is a Set of product ids.
export const couponFor = (product, used, now = new Date()) => (product.coupon > 0 && now < new Date(product.couponEnds) && !used.has(product.id) ? product.coupon : 0)
export const paidPrice = (product, percent) => Math.round(product.price * (1 - percent / 100))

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
