import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import useRequireSignIn from '../hooks/useRequireSignIn'
import { useStore } from '../store/useStore'
import { formatPrice } from '../utils/formatPrice'
import { maxQty } from '../utils/pricing'

const inDays = (n) => {
  const d = new Date()
  d.setDate(d.getDate() + n)
  return d.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })
}

export default function BuyBox({ product }) {
  const { price, stock, id } = product
  const { state, actions } = useStore()
  const guard = useRequireSignIn()
  const navigate = useNavigate()
  const [qty, setQty] = useState(1)
  const [added, setAdded] = useState(false)
  const inCart = state.cart.find((l) => l.id === id)?.qty ?? 0
  const room = maxQty(product) - inCart // how many more may still be added
  const chosen = Math.min(qty, Math.max(room, 1))
  const wished = state.wishlist.includes(id)

  const add = guard(async () => {
    if (await actions.add([{ productId: id, qty: chosen }])) setAdded(true)
  })
  const buyNow = guard(async () => {
    if (room > 0 && !(await actions.add([{ productId: id, qty: chosen }]))) return // the problem banner says why
    navigate('/cart')
  })
  const message = !stock ? 'Currently unavailable' : stock <= 5 ? `Only ${stock} left in stock` : 'In stock'

  return (
    <aside className="buybox">
      <p className="price">{formatPrice(price)}</p>
      <p><b>FREE delivery {inDays(3)}</b>. Or fastest delivery <b>{inDays(1)}</b>.</p>
      <p className="link">📍 Deliver to India</p>
      <p className={stock ? 'in-stock' : 'out-stock'}>{message}</p>
      <select aria-label="Quantity" value={chosen} onChange={(e) => { setQty(Number(e.target.value)); setAdded(false) }} disabled={room < 1}>
        {Array.from({ length: Math.max(room, 1) }, (_, i) => <option key={i} value={i + 1}>Quantity: {i + 1}</option>)}
      </select>
      <button className="btn" disabled={room < 1} onClick={add}>Add to cart</button>
      <button className="btn buy" disabled={room < 1 && !inCart} onClick={buyNow}>Buy Now</button>
      <p role="status" className="added">{[added && `✓ Added to cart (${inCart} in cart)`, inCart && room < 1 && `Maximum quantity (${maxQty(product)}) is in your cart`].filter(Boolean).join(' · ')}</p>
      <dl>
        <dt>Ships from</dt><dd>Amazon</dd>
        <dt>Sold by</dt><dd className="link">Clone Retail</dd>
        <dt>Payment</dt><dd className="link">Secure transaction</dd>
      </dl>
      <button className="btn ghost" aria-pressed={wished} onClick={guard(() => actions.wish(id, !wished))}>{wished ? '♥ On your Wish List' : '♡ Add to Wish List'}</button>
      {wished && <Link className="link" to="/wishlist">View your Wish List</Link>}
    </aside>
  )
}
