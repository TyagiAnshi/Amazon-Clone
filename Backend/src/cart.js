import { HttpError } from './middleware/errors.js'
import Product from './models/Product.js'
import User from './models/User.js'
import { MAX_CART_LINES, MAX_PER_PRODUCT, maxQty } from './rules.js'

const plain = (cart) => cart.map(({ productId, qty }) => ({ productId, qty }))

async function productsById(ids) {
  const found = await Product.find({ id: { $in: ids } }).lean()
  return new Map(found.map((p) => [p.id, p]))
}

// Pure: returns the new cart. Quantities are cut to the limit (10 or the stock); out-of-stock products are not added.
export function addToCart(cart, items, products) {
  const next = plain(cart)
  for (const { productId, qty } of items) {
    const product = products.get(productId)
    if (!product) throw new HttpError(404, 'NOT_FOUND', 'Product not found.')
    if (maxQty(product) < 1) continue
    const line = next.find((l) => l.productId === productId)
    if (line) line.qty = Math.min(maxQty(product), line.qty + qty)
    else next.push({ productId, qty: Math.min(maxQty(product), qty) })
  }
  if (next.length > MAX_CART_LINES) throw new HttpError(400, 'CART_FULL', 'Your cart is full.')
  return next
}

// Puts claimed lines back exactly as they were, even for products that have since sold out (the user must see why the
// order was refused). Anything added in the meantime is kept; only the per-product cap applies.
export function mergeLines(cart, lines) {
  const next = plain(cart)
  for (const { productId, qty } of lines) {
    const line = next.find((l) => l.productId === productId)
    if (line) line.qty = Math.min(MAX_PER_PRODUCT, line.qty + qty)
    else next.push({ productId, qty })
  }
  return next
}

// Loads the user, applies `change(cart)` and saves. A concurrent edit fails the save, so retry a few times, then give up.
export async function editCart(userId, change, attempts = 3) {
  for (let i = 0; i < attempts; i++) {
    const user = await User.findById(userId)
    if (!user) throw new HttpError(401, 'UNAUTHENTICATED', 'Please sign in.')
    user.cart = await change(plain(user.cart))
    try {
      await user.save()
      return plain(user.cart)
    } catch (err) {
      if (err?.name !== 'VersionError') throw err
    }
  }
  throw new HttpError(409, 'CONFLICT', 'Your cart changed at the same time. Please try again.')
}

export { productsById }
