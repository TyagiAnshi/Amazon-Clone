import { useCallback, useEffect, useState } from 'react'
import { api } from '../api/client'
import { getReviews, ratingBreakdown, ratingCount } from '../data/reviews'
import useRequireSignIn from '../hooks/useRequireSignIn'
import { formatDate } from '../utils/formatDate'
import ReviewForm from './ReviewForm'
import Stars from './Stars'

export default function Reviews({ product }) {
  const bars = ratingBreakdown(product.rating)
  const guard = useRequireSignIn()
  const [writing, setWriting] = useState(false)
  const [saved, setSaved] = useState({ list: [], failed: false })

  // Reviews written by real users come from the server; the generated samples below them stay local (DEC-016)
  const load = useCallback(() => api(`/products/${product.id}/reviews`).then(({ reviews }) => setSaved({ list: reviews, failed: false }), () => setSaved({ list: [], failed: true })), [product.id])
  useEffect(() => {
    load()
  }, [load])

  const own = saved.list.map((r, i) => ({ ...r, key: `own-${i}`, own: true, date: formatDate(r.date) }))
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
        {writing ? <ReviewForm productId={product.id} onSaved={() => { setWriting(false); load() }} onCancel={() => setWriting(false)} /> : <button className="btn wide" onClick={guard(() => setWriting(true))}>Write a product review</button>}
      </aside>
      <div>
        <h2>Top reviews from India</h2>
        {saved.failed && <p className="muted" role="status">Reviews from other customers could not be loaded right now.</p>}
        {[...own, ...getReviews(product)].map((r) => (
          <article className="review" key={r.key}>
            <p className="reviewer"><span className="avatar">{r.name[0]}</span>{r.name}</p>
            <p><Stars rating={r.stars} /> <b>{r.headline}</b></p>
            <p className="muted">Reviewed in India on {r.date}</p>
            {r.verified && <p className="verified">Verified Purchase</p>}
            <p>{r.body}</p>
          </article>
        ))}
      </div>
    </section>
  )
}
