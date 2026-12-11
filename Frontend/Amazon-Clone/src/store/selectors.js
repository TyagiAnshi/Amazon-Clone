import { couponPercent, couponPrice } from '../data/coupons'
import { getProduct } from '../data/products'

// Products this shopper already got a coupon for (the server allows one use per product)
export const usedCoupons = (s) => new Set(s.orders.flatMap((o) => o.items.filter((i) => i.couponPercent > 0).map((i) => i.id)))
export const cartLines = (s) => {
  const used = usedCoupons(s)
  return s.cart.map((l) => ({ product: getProduct(l.id), qty: l.qty })).filter((l) => l.product).map((l) => ({ ...l, off: couponPercent(l.product, used), pay: couponPrice(l.product, used) }))
}
export const cartCount = (s) => s.cart.reduce((n, l) => n + l.qty, 0)
export const subtotal = (lines) => lines.reduce((sum, { pay, qty }) => sum + pay * qty, 0)
export const currentUser = (s) => s.user
export const orderTotal = (o) => o.items.reduce((sum, i) => sum + i.price * i.qty, 0)
