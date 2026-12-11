import { maxQty } from '../utils/pricing'

// The cart of a visitor who is not signed in (DEC-052). It is the one thing kept in browser storage, and it holds
// only product ids and quantities, nothing personal. Signing in moves it into the account and clears it.
const KEY = 'guestCart'
export const MAX_LINES = 20 // same as the most lines one "add to cart" request may carry

// Anything that is not a clean list of { id, qty } is dropped, because storage can be edited or corrupted
export const cleanCart = (list) => {
  if (!Array.isArray(list)) return []
  const seen = new Set()
  const lines = []
  for (const l of list) {
    if (Number.isInteger(l?.id) && Number.isInteger(l?.qty) && l.qty >= 1 && l.qty <= 10 && !seen.has(l.id)) {
      seen.add(l.id)
      lines.push({ id: l.id, qty: l.qty })
    }
    if (lines.length === MAX_LINES) break
  }
  return lines
}

export function readGuestCart() {
  try {
    return cleanCart(JSON.parse(localStorage.getItem(KEY) ?? '[]'))
  } catch {
    return [] // storage blocked, or the text is not JSON: start with an empty cart
  }
}

export function writeGuestCart(cart) {
  try {
    if (cart.length) localStorage.setItem(KEY, JSON.stringify(cart))
    else localStorage.removeItem(KEY)
  } catch (err) {
    console.warn('The guest cart could not be saved in this browser:', err.message) // it still works until the page closes
  }
}

// Same rules as the server's cart: unknown or sold-out products are skipped, quantities stop at 10 or the stock.
// Returns the new cart, or null when it would hold more than MAX_LINES products.
export function addToGuestCart(cart, items, products) {
  const next = cart.map((l) => ({ ...l }))
  for (const { productId, qty } of items) {
    const product = products.find((p) => p.id === productId)
    if (!product || maxQty(product) < 1) continue
    const line = next.find((l) => l.id === productId)
    if (line) line.qty = Math.min(maxQty(product), line.qty + qty)
    else next.push({ id: productId, qty: Math.min(maxQty(product), qty) })
  }
  return next.length > MAX_LINES ? null : next
}

export function setGuestQty(cart, id, qty, products) {
  const product = products.find((p) => p.id === id)
  if (qty < 1 || !product) return cart.filter((l) => l.id !== id)
  return cart.map((l) => (l.id === id ? { ...l, qty: Math.min(qty, maxQty(product)) } : l))
}
