import { Link } from 'react-router-dom'
import { cartLines, subtotal } from '../store/selectors'
import { useStore } from '../store/useStore'
import { formatPrice } from '../utils/formatPrice'
import CartLine from './CartLine'

export default function CartSidebar() {
  const lines = cartLines(useStore().state)
  if (!lines.length) return null
  return (
    <aside className="cart-side" aria-label="Your cart">
      <p>Subtotal</p>
      <b className="sub">{formatPrice(subtotal(lines))}</b>
      <Link to="/cart" className="btn">Go to Cart</Link>
      {lines.map((l) => <CartLine key={l.product.id} {...l} compact />)}
    </aside>
  )
}
