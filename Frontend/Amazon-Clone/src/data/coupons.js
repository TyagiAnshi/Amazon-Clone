import { products } from './products'

// Sample coupons, display only (DEC-041): a fixed rule stands in for real coupon data, and checkout never applies them
export const couponPercent = ({ id }) => [0, 5, 10, 15][id % 4]
export const couponPrice = (p) => Math.round(p.price * (1 - couponPercent(p) / 100))
export const couponProducts = products.filter((p) => couponPercent(p) > 0)
