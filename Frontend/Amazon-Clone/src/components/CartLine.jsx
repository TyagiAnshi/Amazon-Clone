import { Link } from 'react-router-dom'
import { couponPercent, couponPrice } from '../data/coupons'
import { useStore } from '../store/useStore'
import { formatPrice } from '../utils/formatPrice'
import { maxQty } from '../utils/pricing'
import Img from './Img'

// One cart row, used on the cart page and (compact) in the product page sidebar
export default function CartLine({ product, qty, compact = false }) {
  const { actions } = useStore()
  const { id, title, image } = product
  const off = couponPercent(product)
  const set = (n) => actions.setQty(id, n)
  return (
    <div className={`cart-line${compact ? ' compact' : ''}`}>
      <Link to={`/product/${id}`}><Img src={image} alt={title} /></Link>
      <div className="cart-line-info">
        {!compact && <Link className="link" to={`/product/${id}`}>{title}</Link>}
        <b>{formatPrice(couponPrice(product))}</b>
        {off > 0 && <small className="coupon">{off}% coupon applied</small>}
        <div className="stepper">
          <button aria-label={qty === 1 ? `Remove ${title}` : `Decrease quantity of ${title}`} onClick={() => set(qty - 1)}>{qty === 1 ? '🗑' : '−'}</button>
          <span aria-label={`Quantity of ${title}`}>{qty}</span>
          <button aria-label={`Increase quantity of ${title}`} onClick={() => set(qty + 1)} disabled={qty >= maxQty(product)}>+</button>
        </div>
        {!compact && <button className="link plain" onClick={() => actions.remove(id)}>Delete</button>}
      </div>
    </div>
  )
}
