import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import FilterPanel from '../components/FilterPanel'
import Notice from '../components/Notice'
import ProductGrid from '../components/ProductGrid'
import RadioGroup from '../components/RadioGroup'
import { discountSteps, priceBuckets, sortOptions } from '../data/filters'
import usePageTitle from '../hooks/usePageTitle'
import { useStore } from '../store/useStore'
import { filterProducts, NO_FILTER, sortProducts } from '../utils/productFilter'

const START = { category: '', rating: 0, bucket: 0, discount: 0, coupon: false, sort: 'featured' }

// Remounted for every new search (see `key` below), so filters never carry over to a different query
function Results({ q, found }) {
  const [f, setF] = useState(START)
  const set = (patch) => setF((old) => ({ ...old, ...patch }))
  const { min, max } = priceBuckets[f.bucket]
  const items = sortProducts(filterProducts(found, { ...NO_FILTER, category: f.category, minRating: f.rating, minPrice: min, maxPrice: max, minDiscount: f.discount, coupon: f.coupon }), f.sort)
  const categories = [...new Set(found.map((p) => p.category))].sort()
  const narrowed = Boolean(f.category || f.rating || f.bucket || f.discount || f.coupon)

  return (
    <main className="section">
      <div className="results-head">
        <h2>{q ? `${items.length} ${items.length === 1 ? 'result' : 'results'} for “${q}”` : `${items.length} ${items.length === 1 ? 'product' : 'products'}`}</h2>
        <label>Sort by <select value={f.sort} onChange={(e) => set({ sort: e.target.value })}>{sortOptions.map(([v, label]) => <option key={v} value={v}>{label}</option>)}</select></label>
      </div>
      <div className="filter-layout">
        <FilterPanel>
          <RadioGroup legend="Department" name="category" options={[['', 'All'], ...categories.map((c) => [c, c])]} value={f.category} onChange={(category) => set({ category })} />
          <RadioGroup legend="Customer Reviews" name="rating" options={[[0, 'All'], [4, '4 Stars & Up']]} value={f.rating} onChange={(rating) => set({ rating })} />
          <RadioGroup legend="Price" name="price" options={priceBuckets.map((b, i) => [i, b.label])} value={f.bucket} onChange={(bucket) => set({ bucket })} />
          <RadioGroup legend="Discount" name="discount" options={discountSteps.map((n) => [n, n ? `${n}% Off or more` : 'All'])} value={f.discount} onChange={(discount) => set({ discount })} />
          <fieldset>
            <legend>Deals & Discounts</legend>
            <label className="radio"><input type="checkbox" checked={f.coupon} onChange={(e) => set({ coupon: e.target.checked })} /> Coupons</label>
          </fieldset>
          {narrowed && <button className="btn" onClick={() => setF((old) => ({ ...START, sort: old.sort }))}>Clear filters</button>}
        </FilterPanel>
        <section aria-label="Results">
          {items.length ? <ProductGrid items={items} /> : <p role="status">No products match these filters.</p>}
        </section>
      </div>
    </main>
  )
}

export default function Search() {
  const [params] = useSearchParams()
  const { products } = useStore().state
  const q = (params.get('q') ?? '').trim().slice(0, 100)
  const needle = q.toLowerCase()
  const found = needle ? products.filter((p) => `${p.title} ${p.category}`.toLowerCase().includes(needle)) : products
  usePageTitle(q ? `Results for ${q}` : 'All products')

  if (!found.length) return <Notice title="No results found" message={`Nothing matches “${q}”. Try a different word.`} cta="Back to home" />
  return <Results key={q} q={q} found={found} />
}
