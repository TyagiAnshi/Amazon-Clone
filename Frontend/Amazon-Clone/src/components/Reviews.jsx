import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { getReviews, ratingBreakdown, ratingCount } from '../data/reviews'
import { currentUser, reviewsFor } from '../store/selectors'
import { useStore } from '../store/useStore'
import ReviewForm from './ReviewForm'
import Stars from './Stars'
import { formatDate } from '../utils/formatDate'

export default function Reviews({ product }) {
  const bars = ratingBreakdown(product.rating)
  const { state } = useStore()
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const [writing, setWriting] = useState(false)
  const mine = reviewsFor(state, product.id).map((r) => ({ key: `${r.email}`, ...r, date: formatDate(r.date) }))
  // Signed-out visitors are sent to Sign in and back here
  const onWrite = () => (currentUser(state) ? setWriting(true) : navigate('/login', { state: { from: pathname } }))
  return (
    <section id="reviews" className="reviews">
      <aside>
        <h2>Customer reviews</h2>
        <p className="avg"><b>{product.rating.toFixed(1)}</b> <Stars rating={product.rating} /></p>
        <p className="muted">{ratingCount(product.id)} global ratings</p>
        {bars.map((pct, i) => (
          <div className="bar-row" key={i}>
            <span>{5 - i} star</span>
            <div className="bar"><i style={{ width: `${pct}%` }} /></div>
            <span>{pct}%</span>
          </div>
        ))}
        {writing ? <ReviewForm productId={product.id} onDone={() => setWriting(false)} /> : <button className="btn wide" onClick={onWrite}>Write a product review</button>}
      </aside>
      <div>
        <h2>Top reviews from India</h2>
        {[...mine, ...getReviews(product)].map((r) => (
          <article className="review" key={r.key}>
            <p className="reviewer"><span className="avatar">{r.name[0]}</span>{r.name}</p>
            <p><Stars rating={r.stars} /> <b>{r.headline}</b></p>
            <p className="muted">Reviewed in India on {r.date}</p>
            {r.email ? null : <p className="verified">Verified Purchase</p>}
            <p>{r.body}</p>
          </article>
        ))}
      </div>
    </section>
  )
}
