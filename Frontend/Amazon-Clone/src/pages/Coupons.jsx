import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import ProductCard from '../components/ProductCard'
import { couponPercent, couponPrice, couponProducts } from '../data/coupons'
import { displayFilters } from '../data/couponFilters'
import usePageTitle from '../hooks/usePageTitle'
import { discountPercent } from '../utils/pricing'
import { formatPrice } from '../utils/formatPrice'
import { filterProducts, NO_FILTER } from '../utils/productFilter'

const prices = couponProducts.map((p) => p.price)
const LOW = Math.min(...prices)
const HIGH = Math.max(...prices)
const TOP_DISCOUNT = Math.max(...couponProducts.map(discountPercent))
const categories = [...new Set(couponProducts.map((p) => p.category))].sort()
const START = { ...NO_FILTER, minPrice: LOW, maxPrice: HIGH }
const pills = [['/c/grocery', 'Grocery'], ['/c/mobiles', 'Mobiles'], ['/c/electronics', 'Electronics'], ['/c/bestsellers', 'Bestsellers']]

export default function Coupons() {
  usePageTitle('Coupons')
  const [f, setF] = useState(START)
  const set = (patch) => setF((old) => ({ ...old, ...patch }))
  const shown = useMemo(() => filterProducts(couponProducts, f), [f])
  const active = [
    f.category && f.category,
    f.minRating && `${f.minRating} stars & up`,
    (f.minPrice > LOW || f.maxPrice < HIGH) && `${formatPrice(f.minPrice)} – ${formatPrice(f.maxPrice)}`,
    f.minDiscount && `${f.minDiscount}% off or more`,
  ].filter(Boolean)

  return (
    <main className="coupons">
      <nav className="deal-menu" aria-label="Deals"><Link to="/c/deals">Today’s Deals</Link><Link to="/coupons" aria-current="page">Coupons</Link></nav>
      <h1>Coupons</h1>
      <nav className="subtabs" aria-label="Shop by section">
        {pills.map(([to, label]) => <Link key={to} to={to}>{label}</Link>)}
        <Link to="/coupons" aria-current="page">Coupons</Link>
      </nav>
      <div className="coupons-layout">
        <aside className="filters" aria-label="Filters">
          {active.length > 0 && (
            <section>
              <h2>Filtered by</h2>
              <p>{active.map((a) => <span className="chip" key={a}>{a}</span>)}</p>
              <button className="link plain" onClick={() => setF(START)}>Clear Filters</button>
            </section>
          )}
          <fieldset>
            <legend>Department</legend>
            {['', ...categories].map((c) => (
              <label key={c} className="radio"><input type="radio" name="category" checked={f.category === c} onChange={() => set({ category: c })} /> {c || 'All'}</label>
            ))}
          </fieldset>
          <fieldset>
            <legend>Customer Reviews</legend>
            {[[0, 'All'], [4, '4 stars & up']].map(([n, label]) => (
              <label key={n} className="radio"><input type="radio" name="rating" checked={f.minRating === n} onChange={() => set({ minRating: n })} /> {label}</label>
            ))}
          </fieldset>
          <fieldset>
            <legend>Price</legend>
            <b>{formatPrice(f.minPrice)} – {formatPrice(f.maxPrice)}</b>
            <label>Minimum price<input type="range" min={LOW} max={HIGH} value={f.minPrice} onChange={(e) => set({ minPrice: Math.min(Number(e.target.value), f.maxPrice) })} /></label>
            <label>Maximum price<input type="range" min={LOW} max={HIGH} value={f.maxPrice} onChange={(e) => set({ maxPrice: Math.max(Number(e.target.value), f.minPrice) })} /></label>
          </fieldset>
          <fieldset>
            <legend>Discount</legend>
            <b>{f.minDiscount}% off or more</b>
            <label>Minimum discount<input type="range" min={0} max={TOP_DISCOUNT} value={f.minDiscount} onChange={(e) => set({ minDiscount: Number(e.target.value) })} /></label>
          </fieldset>
          <p className="muted">The groups below are not connected to products in the demo.</p>
          {displayFilters.map((g) => (
            <details key={g.title}>
              <summary>{g.title}</summary>
              {g.options.map((o) => <label key={o} className="radio"><input type="checkbox" disabled /> {o}</label>)}
            </details>
          ))}
        </aside>
        <section aria-label="Results">
          <p className="muted" role="status">{shown.length} {shown.length === 1 ? 'result' : 'results'}</p>
          {shown.length ? (
            <div className="grid">
              {shown.map((p) => <ProductCard key={p.id} {...p} perk={<p className="coupon">You pay <b>{formatPrice(couponPrice(p))}</b> with {couponPercent(p)}% coupon</p>} />)}
            </div>
          ) : <p>No coupons match these filters.</p>}
        </section>
      </div>
    </main>
  )
}
