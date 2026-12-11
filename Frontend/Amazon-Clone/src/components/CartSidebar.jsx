import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { cartCount, cartLines, subtotal } from '../store/selectors'
import { useStore } from '../store/useStore'
import { formatPrice } from '../utils/formatPrice'
import CartLine from './CartLine'

// Pages that show the cart themselves, or are plain forms
const HIDDEN_ON = ['/cart', '/checkout', '/login', '/register']

export default function CartSidebar() {
  const { pathname } = useLocation()
  const { state } = useStore()
  const lines = cartLines(state)
  const [open, setOpen] = useState(true) // kept while browsing, because this component stays mounted in the layout
  if (!lines.length || HIDDEN_ON.includes(pathname)) return null
  if (!open) return <button className="cart-tab" aria-label={`Show cart, ${cartCount(state)} items`} onClick={() => setOpen(true)}>🛒 <b>{cartCount(state)}</b></button>
  return (
    <aside className="cart-side" aria-label="Your cart">
      <button className="cart-close" aria-label="Close cart panel" onClick={() => setOpen(false)}>✕</button>
      <p>Subtotal</p>
      <b className="sub">{formatPrice(subtotal(lines))}</b>
      <Link to="/cart" className="btn">Go to Cart</Link>
      {lines.map((l) => <CartLine key={l.product.id} {...l} compact />)}
    </aside>
  )
}
