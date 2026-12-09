import { PAYMENT_LABELS } from '../data/payments'
import { getProduct } from '../data/products'
import { maxQty } from '../utils/pricing'
import { EMAIL } from '../utils/validate'

export const ADDRESS_FIELDS = ['fullName', 'phone', 'pincode', 'line1', 'city', 'state']
export const PAYMENTS = Object.keys(PAYMENT_LABELS)
export const initialState = { cart: [], wishlist: [], users: [], session: null, orders: [], reviews: [] }

const text = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '')
const email = (v) => (typeof v === 'string' && EMAIL.test(v.trim()) ? v.trim().toLowerCase().slice(0, 120) : '')
const list = (v, max) => (Array.isArray(v) ? v.slice(0, max) : [])
const unique = (items, key) => items.filter((x, i) => items.findIndex((y) => y[key] === x[key]) === i)

function cleanOrder(o) {
  const items = list(o?.items, 50)
    .map((i) => ({ id: i?.id, qty: i?.qty, price: i?.price }))
    .filter((i) => getProduct(i.id) && Number.isInteger(i.qty) && i.qty >= 1 && i.qty <= 10 && Number.isFinite(i.price) && i.price >= 0)
  const date = new Date(o?.date)
  const id = text(o?.id, 40)
  if (!items.length || !id || !email(o?.email) || Number.isNaN(date.getTime())) return null
  return {
    id,
    email: email(o.email),
    date: date.toISOString(),
    items,
    payment: PAYMENTS.includes(o.payment) ? o.payment : 'cod',
    address: Object.fromEntries(ADDRESS_FIELDS.map((k) => [k, text(o.address?.[k], 150)])),
  }
}

function cleanReview(r) {
  const stars = r?.stars
  const review = { productId: r?.productId, email: email(r?.email), name: text(r?.name, 60), stars, headline: text(r?.headline, 80), body: text(r?.body, 1000), date: new Date(r?.date) }
  const valid = getProduct(review.productId) && review.email && review.name && review.headline && review.body && Number.isInteger(stars) && stars >= 1 && stars <= 5 && !Number.isNaN(review.date.getTime())
  return valid ? { ...review, date: review.date.toISOString() } : null
}

// Turns anything read from storage into a valid state. Unknown or broken parts are dropped, never trusted.
export function sanitize(raw) {
  const r = raw && typeof raw === 'object' ? raw : {}
  const cart = unique(
    list(r.cart, 100)
      .filter((l) => getProduct(l?.id) && Number.isInteger(l.qty) && l.qty >= 1 && maxQty(getProduct(l.id)) >= 1)
      .map((l) => ({ id: l.id, qty: Math.min(l.qty, maxQty(getProduct(l.id))) })),
    'id',
  )
  const users = unique(
    list(r.users, 20).map((u) => ({ name: text(u?.name, 60), email: email(u?.email) })).filter((u) => u.name && u.email),
    'email',
  )
  return {
    cart,
    wishlist: [...new Set(list(r.wishlist, 100).filter((id) => getProduct(id)))],
    users,
    session: users.some((u) => u.email === r.session) ? r.session : null,
    orders: list(r.orders, 50).map(cleanOrder).filter(Boolean),
    // one review per person per product
    reviews: list(r.reviews, 200).map(cleanReview).filter(Boolean).filter((v, i, all) => all.findIndex((w) => w.productId === v.productId && w.email === v.email) === i),
  }
}
