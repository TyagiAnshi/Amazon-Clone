import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import useRequireSignIn from '../hooks/useRequireSignIn'
import { useStore } from '../store/useStore'
import { formatPrice } from '../utils/formatPrice'
import { maxQty } from '../utils/pricing'
import Img from './Img'
import Stars from './Stars'

export default function ProductCard({ id, title, price, rating, image, stock, perk, children }) {
  const { state, actions } = useStore()
  const guard = useRequireSignIn()
  const [added, setAdded] = useState(false)
  const to = `/product/${id}`
  const full = (state.cart.find((l) => l.id === id)?.qty ?? 0) >= maxQty({ stock })

  useEffect(() => {
    if (!added) return
    const timer = setTimeout(() => setAdded(false), 1500)
    return () => clearTimeout(timer)
  }, [added])

  return (
    <article className="card">
      <Link to={to}><Img src={image} alt={title} /></Link>
      <h3><Link to={to}>{title}</Link></h3>
      <Stars rating={rating} />
      {perk}
      <b>{formatPrice(price)}</b>
      <button className="btn" disabled={full} onClick={guard(async () => { if (await actions.add([{ productId: id, qty: 1 }])) setAdded(true) })}>
        {!stock ? 'Unavailable' : added ? '✓ Added' : full ? 'Maximum in cart' : 'Add to basket'}
      </button>
      {children}
    </article>
  )
}
