import { products } from './products'

// Sample coupons (DEC-043): a fixed rule stands in for real coupon data. The server applies the same rule at checkout
// (Backend/src/rules.js), so couponPrice is what the shopper pays.
export const couponPercent = ({ id }) => [0, 5, 10, 15][id % 4]
export const couponPrice = (p) => Math.round(p.price * (1 - couponPercent(p) / 100))
export const couponProducts = products.filter((p) => couponPercent(p) > 0)
