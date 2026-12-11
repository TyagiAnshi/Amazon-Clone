import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import DisabledFilters from '../components/DisabledFilters'
import FilterPanel from '../components/FilterPanel'
import PromoCodes from '../components/PromoCodes'
import Notice from '../components/Notice'
import ProductCard from '../components/ProductCard'
import RadioGroup from '../components/RadioGroup'
import { couponPercent, couponPrice, couponProducts } from '../data/coupons'
import { displayFilters } from '../data/couponFilters'
import usePageTitle from '../hooks/usePageTitle'
import { usedCoupons } from '../store/selectors'
import { useStore } from '../store/useStore'
import { discountPercent } from '../utils/pricing'
import { formatPrice } from '../utils/formatPrice'
import { filterProducts, NO_FILTER } from '../utils/productFilter'

const pills = [['/grocery', 'Grocery'], ['/c/mobiles', 'Mobiles'], ['/c/electronics', 'Electronics'], ['/c/bestsellers', 'Bestsellers']]

// Everything that depends on the list of coupon products lives here, so a new catalogue starts it fresh (see `key` below)
function CouponResults({ list }) {
  const used = usedCoupons(useStore().state)
  const prices = list.map((p) => p.price)
  const LOW = Math.min(...prices)
  const HIGH = Math.max(...prices)
  const TOP_DISCOUNT = Math.max(...list.map(discountPercent))
  const categories = [...new Set(list.map((p) => p.category))].sort()
  const START = { ...NO_FILTER, minPrice: LOW, maxPrice: HIGH }
  const [f, setF] = useState(START)
  const set = (patch) => setF((old) => ({ ...old, ...patch }))
  const shown = useMemo(() => filterProducts(list, f), [list, f])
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
      <PromoCodes />
      <nav className="subtabs" aria-label="Shop by section">
        {pills.map(([to, label]) => <Link key={to} to={to}>{label}</Link>)}
        <Link to="/coupons" aria-current="page">Coupons</Link>
      </nav>
      <div className="filter-layout">
        <FilterPanel>
          {active.length > 0 && (
            <section>
              <h2>Filtered by</h2>
              <p>{active.map((a) => <span className="chip" key={a}>{a}</span>)}</p>
              <button className="link plain" onClick={() => setF(START)}>Clear Filters</button>
            </section>
          )}
          <RadioGroup legend="Department" name="category" options={['', ...categories].map((c) => [c, c || 'All'])} value={f.category} onChange={(category) => set({ category })} />
          <RadioGroup legend="Customer Reviews" name="rating" options={[[0, 'All'], [4, '4 stars & up']]} value={f.minRating} onChange={(minRating) => set({ minRating })} />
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
          <DisabledFilters groups={displayFilters} />
        </FilterPanel>
        <section aria-label="Results">
          <p className="muted" role="status">{shown.length} {shown.length === 1 ? 'result' : 'results'}</p>
          {shown.length ? (
            <div className="grid">
              {shown.map((p) => <ProductCard key={p.id} {...p} perk={used.has(p.id) ? <p className="coupon">Coupon already used</p> : <p className="coupon">You pay <b>{formatPrice(couponPrice(p))}</b> with {couponPercent(p)}% coupon</p>} />)}
            </div>
          ) : <p>No coupons match these filters.</p>}
        </section>
      </div>
    </main>
  )
}

export default function Coupons() {
  usePageTitle('Coupons')
  const list = couponProducts(useStore().state.products)
  if (!list.length) return <><PromoCodes /><Notice title="No coupons right now" message="Check back soon. Coupons come and go." cta="Back to home" /></>
  return <CouponResults key={`${list.length}-${Math.min(...list.map((p) => p.price))}`} list={list} />
}
