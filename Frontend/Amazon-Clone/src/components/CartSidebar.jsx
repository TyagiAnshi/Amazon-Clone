import { Link, useLocation } from 'react-router-dom'
import { cartLines, subtotal } from '../store/selectors'
import { useStore } from '../store/useStore'
import { formatPrice } from '../utils/formatPrice'
import CartLine from './CartLine'

// Pages that show the cart themselves, or are plain forms
const HIDDEN_ON = ['/cart', '/checkout', '/login', '/register']

export default function CartSidebar() {
  const { pathname } = useLocation()
  const lines = cartLines(useStore().state)
  if (!lines.length || HIDDEN_ON.includes(pathname)) return null
  return (
    <aside className="cart-side" aria-label="Your cart">
      <p>Subtotal</p>
      <b className="sub">{formatPrice(subtotal(lines))}</b>
      <Link to="/cart" className="btn">Go to Cart</Link>
      {lines.map((l) => <CartLine key={l.product.id} {...l} compact />)}
    </aside>
  )
}
