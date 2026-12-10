import { Fragment, useState } from 'react'
import { Link } from 'react-router-dom'
import useRequireSignIn from '../hooks/useRequireSignIn'
import { useStore } from '../store/useStore'
import { formatPrice } from '../utils/formatPrice'
import Img from './Img'

// items[0] is the product being viewed
export default function FrequentlyBought({ items }) {
  const { actions } = useStore()
  const guard = useRequireSignIn()
  const [picked, setPicked] = useState(() => new Set(items.map((p) => p.id)))
  const toggle = (id) =>
    setPicked((prev) => {
      const next = new Set(prev)
      if (!next.delete(id)) next.add(id)
      return next
    })
  const chosen = items.filter((p) => picked.has(p.id))

  return (
    <section className="fbt">
      <h2>Frequently bought together</h2>
      <div className="fbt-row">
        {items.map((p, i) => (
          <Fragment key={p.id}>
            {i > 0 && <span className="plus">+</span>}
            <div className="fbt-item">
              <input type="checkbox" checked={picked.has(p.id)} onChange={() => toggle(p.id)} aria-label={`Include ${p.title}`} />
              <Img src={p.image} alt={p.title} />
              <p>{i === 0 ? <b>This item: </b> : null}<Link to={`/product/${p.id}`}>{p.title}</Link></p>
              <b>{formatPrice(p.price)}</b>
            </div>
          </Fragment>
        ))}
        <div className="fbt-total">
          <p>Total price: <b>{formatPrice(chosen.reduce((sum, p) => sum + p.price, 0))}</b></p>
          <button className="btn" disabled={!chosen.length} onClick={guard(() => actions.add(chosen.map((p) => ({ productId: p.id, qty: 1 }))))}>Add {chosen.length === 1 ? 'item' : `all ${chosen.length}`} to Cart</button>
        </div>
      </div>
    </section>
  )
}
