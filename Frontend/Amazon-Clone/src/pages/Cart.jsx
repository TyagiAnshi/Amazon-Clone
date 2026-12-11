import { Link } from 'react-router-dom'
import CartLine from '../components/CartLine'
import Notice from '../components/Notice'
import usePageTitle from '../hooks/usePageTitle'
import { cartCount, cartLines, currentUser, subtotal } from '../store/selectors'
import { useStore } from '../store/useStore'
import { formatPrice } from '../utils/formatPrice'

export default function Cart() {
  const { state } = useStore()
  const lines = cartLines(state)
  usePageTitle('Shopping Cart')

  if (!lines.length) return <Notice title="Your cart is empty" message="Add products to your cart and they will show up here." cta="Continue shopping" />

  const count = cartCount(state)
  const total = <>Subtotal ({count} {count === 1 ? 'item' : 'items'}): <b>{formatPrice(subtotal(lines))}</b></>
  return (
    <main className="cart-page">
      <section>
        <h1>Shopping Cart</h1>
        {lines.map((l) => <CartLine key={l.product.id} {...l} />)}
        <p className="cart-total">{total}</p>
      </section>
      <aside className="buybox">
        <p>{total}</p>
        <p className="in-stock">Your order qualifies for FREE delivery</p>
        <Link to="/checkout" className="btn buy">Proceed to Buy</Link>
        {!currentUser(state) && <p className="muted">Sign in to check out. Your cart is kept.</p>}
      </aside>
    </main>
  )
}
