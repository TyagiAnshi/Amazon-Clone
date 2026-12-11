import { z } from 'zod'

export const MAX_PER_PRODUCT = 10
export const MAX_CART_LINES = 100
export const PAYMENTS = ['cod', 'upi', 'card'] // only the choice is recorded; no payment is taken

// Most units of one product a single order may hold
export const maxQty = (product) => Math.min(MAX_PER_PRODUCT, product.stock)

// Sample coupons (DEC-043): a fixed rule applied automatically at checkout. Keep in step with src/data/coupons.js in the
// frontend, which shows the same price before the order is placed.
export const couponPercent = ({ id }) => [0, 5, 10, 15][id % 4]
export const paidPrice = (product) => Math.round(product.price * (1 - couponPercent(product) / 100))

// Body field: a JSON number. URL param: digits only, so "1abc", "1e3" and "0x10" are rejected before any query.
export const productId = z.number().int().min(1).max(999999999)
export const paramId = z.object({ productId: z.string().regex(/^[1-9]\d{0,8}$/).transform(Number) })
