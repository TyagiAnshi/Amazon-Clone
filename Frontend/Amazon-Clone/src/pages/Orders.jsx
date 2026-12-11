import { Link } from 'react-router-dom'
import Img from '../components/Img'
import Notice from '../components/Notice'
import usePageTitle from '../hooks/usePageTitle'
import { findProduct, orderTotal } from '../store/selectors'
import { useStore } from '../store/useStore'
import { formatDate } from '../utils/formatDate'
import { formatPrice } from '../utils/formatPrice'

export default function Orders() {
  usePageTitle('Your Orders')
  const { state } = useStore()
  const mine = state.orders // the server only sends this user's orders

  if (!mine.length) return <Notice title="No orders yet" message="When you place an order it will show up here." cta="Start shopping" />

  return (
    <main className="orders">
      <h1>Your Orders</h1>
      {mine.map((o) => (
        <article className="order" key={o.id}>
          <p className="muted">Order placed <b>{formatDate(o.date)}</b> · Total <b>{formatPrice(orderTotal(o))}</b> · Order # {o.id}{o.status === 'cancelled' && <> · <b className="cancelled">Cancelled</b></>}</p>
          <div className="order-items">
            {o.items.map((i) => {
              const p = findProduct(state, i.id)
              return <Link key={i.id} to={`/product/${i.id}`}><Img src={p?.image} alt={p?.title ?? i.title} /></Link>
            })}
          </div>
          <Link className="btn" to={`/orders/${o.id}`}>View order details</Link>
        </article>
      ))}
    </main>
  )
}
