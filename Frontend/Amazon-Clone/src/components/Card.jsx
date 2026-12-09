import { Link } from 'react-router-dom'
import { formatPrice } from '../utils/formatPrice'
import Img from './Img'

export default function Card({ title, sub, bg, pattern, items }) {
  return (
    <article className={`promo ${bg && items.length === 1 ? 'big' : ''}`} data-pattern={pattern} style={{ backgroundColor: bg }}>
      <h2>{title}</h2>
      {sub && <p>{sub}</p>}
      <div className="thumbs">
        {items.map((p) => (
          <Link key={p.id} to={`/product/${p.id}`}>
            <Img src={p.image} alt={p.title} />
            <span>{formatPrice(p.price)}</span>
          </Link>
        ))}
      </div>
    </article>
  )
}
