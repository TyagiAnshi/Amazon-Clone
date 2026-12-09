import { getProduct } from '../data/products'

export const cartLines = (s) => s.cart.map((l) => ({ product: getProduct(l.id), qty: l.qty }))
export const cartCount = (s) => s.cart.reduce((n, l) => n + l.qty, 0)
export const subtotal = (lines) => lines.reduce((sum, { product, qty }) => sum + product.price * qty, 0)
export const currentUser = (s) => s.users.find((u) => u.email === s.session) ?? null
export const orderTotal = (o) => o.items.reduce((sum, i) => sum + i.price * i.qty, 0)
export const reviewsFor = (s, productId) => s.reviews.filter((r) => r.productId === productId)
