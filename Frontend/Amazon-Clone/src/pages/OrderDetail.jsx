import { Link, useLocation, useParams } from 'react-router-dom'
import Img from '../components/Img'
import Notice from '../components/Notice'
import { PAYMENT_LABELS } from '../data/payments'
import { getProduct } from '../data/products'
import usePageTitle from '../hooks/usePageTitle'
import { orderTotal } from '../store/selectors'
import { useStore } from '../store/useStore'
import { formatDate } from '../utils/formatDate'
import { formatPrice } from '../utils/formatPrice'

export default function OrderDetail() {
  const { id } = useParams()
  const { state } = useStore()
  const placed = useLocation().state?.placed === true
  // the server only sends this user's orders, so another user's order id is simply not found
  const order = state.orders.find((o) => o.id === id)
  usePageTitle(order ? `Order ${order.id}` : 'Order not found')

  if (!order) return <Notice title="Order not found" message="We couldn’t find that order in your account." cta="Your orders" />

  const { address } = order
  return (
    <main className="orders">
      {placed && <p className="info" role="status">✓ Order placed, thank you! A confirmation is shown below.</p>}
      <h1>Order # {order.id}</h1>
      <p className="muted">Placed on {formatDate(order.date)} · Arriving by <b>{formatDate(order.date, 3)}</b></p>
      <div className="order">
        <h2>Delivering to</h2>
        <p>{address.fullName}<br />{address.line1}<br />{address.city}, {address.state} {address.pincode}<br />Mobile: {address.phone}</p>
        <h2>Payment</h2>
        <p>{PAYMENT_LABELS[order.payment]}</p>
      </div>
      <div className="order">
        <h2>Items</h2>
        {order.items.map((i) => (
          <div className="cart-line" key={i.id}>
            <Link to={`/product/${i.id}`}><Img src={getProduct(i.id).image} alt={getProduct(i.id).title} /></Link>
            <div className="cart-line-info">
              <Link className="link" to={`/product/${i.id}`}>{getProduct(i.id).title}</Link>
              <span>{formatPrice(i.price)} × {i.qty}{i.couponPercent > 0 && ` (${i.couponPercent}% coupon applied)`}</span>
            </div>
          </div>
        ))}
        <p className="cart-total">Order total: <b>{formatPrice(orderTotal(order))}</b></p>
      </div>
    </main>
  )
}
