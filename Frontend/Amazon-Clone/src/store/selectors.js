import { couponPercent, couponPrice } from '../data/coupons'
import { maxQty } from '../utils/pricing'

// Products this shopper already got a coupon for (the server allows one use per product; a cancelled order does not count)
// Products come from the store: the server's catalogue when it loaded, the bundled copy otherwise (DEC-051)
export const findProduct = (s, id) => s.products.find((p) => p.id === id)
export const usedCoupons = (s) => new Set(s.orders.filter((o) => o.status !== 'cancelled').flatMap((o) => o.items.filter((i) => i.couponPercent > 0).map((i) => i.id)))
export const cartLines = (s) => {
  const used = usedCoupons(s)
  return s.cart.map((l) => ({ product: findProduct(s, l.id), qty: l.qty })).filter((l) => l.product).map((l) => ({ ...l, off: couponPercent(l.product, used), pay: couponPrice(l.product, used) }))
}
export const cartCount = (s) => s.cart.reduce((n, l) => n + l.qty, 0)
export const subtotal = (lines) => lines.reduce((sum, { pay, qty }) => sum + pay * qty, 0)
export const currentUser = (s) => s.user
export const orderTotal = (o) => o.items.reduce((sum, i) => sum + i.price * i.qty, 0) - (o.codeOff ?? 0)
export const defaultAddress = (s) => s.addresses.find((a) => a.isDefault)
// What "Deliver to" shows: a pincode typed this visit, else the default saved address
export const deliverTo = (s) => (s.pincode ? { pincode: s.pincode } : defaultAddress(s) ?? null)
// Up to `n` different products from the latest orders that can still be bought, newest first
export const buyAgain = (s, n = 3) => [...new Set(s.orders.flatMap((o) => o.items.map((i) => i.id)))].map((id) => findProduct(s, id)).filter((p) => p && maxQty(p) > 0).slice(0, n)
