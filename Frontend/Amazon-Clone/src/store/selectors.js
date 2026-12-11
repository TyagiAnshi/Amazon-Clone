import { couponPrice } from '../data/coupons'
import { getProduct } from '../data/products'

export const cartLines = (s) => s.cart.map((l) => ({ product: getProduct(l.id), qty: l.qty })).filter((l) => l.product)
export const cartCount = (s) => s.cart.reduce((n, l) => n + l.qty, 0)
export const subtotal = (lines) => lines.reduce((sum, { product, qty }) => sum + couponPrice(product) * qty, 0)
export const currentUser = (s) => s.user
export const orderTotal = (o) => o.items.reduce((sum, i) => sum + i.price * i.qty, 0)
