import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import DisabledFilters from '../components/DisabledFilters'
import FilterPanel from '../components/FilterPanel'
import Img from '../components/Img'
import ProductGrid from '../components/ProductGrid'
import RadioGroup from '../components/RadioGroup'
import { discountSteps, priceBuckets } from '../data/filters'
import { groceryCategories, groceryDisplayFilters, groceryTiles } from '../data/grocery'
import usePageTitle from '../hooks/usePageTitle'
import { useStore } from '../store/useStore'
import { filterProducts, NO_FILTER } from '../utils/productFilter'

const label = (slug) => groceryCategories.find((c) => c.slug === slug)?.label
const quick = ['fresh-fruits-vegetables', 'coffee-tea-beverages', 'meat-poultry-seafood']

export default function Grocery() {
  usePageTitle('Grocery & Gourmet Foods')
  const { products } = useStore().state
  const groceries = useMemo(() => products.filter((p) => p.category === 'Groceries'), [products])
  const photo = (title) => products.find((p) => p.title === title)
  const hero = ['Apple', 'Milk', 'Honey Jar'].map(photo).filter(Boolean)
  const [params] = useSearchParams()
  // an unknown ?type= falls back to everything
  const slug = groceryCategories.some((c) => c.slug === params.get('type')) ? params.get('type') : ''
  const [rating, setRating] = useState(0)
  const [bucket, setBucket] = useState(0)
  const [discount, setDiscount] = useState(0)
  const [coupon, setCoupon] = useState(false)
  const { min, max } = priceBuckets[bucket]
  const narrowed = Boolean(slug || rating || bucket || discount || coupon)
  const items = filterProducts(groceries, { ...NO_FILTER, subcategory: slug, minRating: rating, minPrice: min, maxPrice: max, minDiscount: discount, coupon })

  return (
    <main className="grocery">
      <nav className="deal-menu" aria-label="Grocery sections">
        <Link to="/grocery" aria-current={slug ? undefined : 'page'}>Grocery & Gourmet Foods</Link>
        <Link to="/c/bestsellers">Bestsellers</Link>
        {quick.map((s) => <Link key={s} to={`?type=${s}`} aria-current={s === slug ? 'page' : undefined}>{label(s)}</Link>)}
      </nav>
      <div className="filter-layout">
        <FilterPanel>
          <nav aria-label="Category" className="cat-tree">
            <h2>Category</h2>
            <Link to="/grocery" aria-current={slug ? undefined : 'page'}><b>Grocery & Gourmet Foods</b></Link>
            {groceryCategories.map((c) => <Link key={c.slug} to={`?type=${c.slug}`} aria-current={c.slug === slug ? 'page' : undefined}>{c.label}</Link>)}
          </nav>
          <RadioGroup legend="Customer Reviews" name="rating" options={[[0, 'All'], [4, '4 Stars & Up']]} value={rating} onChange={setRating} />
          <RadioGroup legend="Price" name="price" options={priceBuckets.map((b, i) => [i, b.label])} value={bucket} onChange={setBucket} />
          <RadioGroup legend="Discount" name="discount" options={discountSteps.map((n) => [n, n ? `${n}% Off or more` : 'All'])} value={discount} onChange={setDiscount} />
          <fieldset>
            <legend>Deals & Discounts</legend>
            <label className="radio"><input type="checkbox" checked={coupon} onChange={(e) => setCoupon(e.target.checked)} /> Coupons</label>
          </fieldset>
          <DisabledFilters groups={groceryDisplayFilters} />
        </FilterPanel>
        <div className="grocery-main">
          <h1>Grocery & Gourmet Foods</h1>
          <nav className="gtiles" aria-label="Shop by category">
            {groceryTiles.map(([s, name, title]) => (
              <Link key={s} to={`?type=${s}`}><Img src={photo(title)?.image} alt="" /><span>{name}</span></Link>
            ))}
          </nav>
          <nav className="gtiles offers" aria-label="Offers">
            <Link to="/c/deals"><span aria-hidden="true">🏷️</span><span>Deals</span></Link>
            <Link to="/coupons"><span aria-hidden="true">🎟️</span><span>Coupons</span></Link>
          </nav>
          <section className="gbanner" aria-label="Fresh groceries">
            <div><h2>Fresh groceries,<br />delivered</h2><p>Fruit, vegetables, dairy, meat and pantry staples</p></div>
            <div>{hero.map((p) => <Img key={p.id} src={p.image} alt={p.title} />)}</div>
          </section>
          {narrowed ? (
            <section aria-label="Results">
              <h2>{slug ? label(slug) : 'Results'}</h2>
              <p className="muted" role="status">{items.length} {items.length === 1 ? 'result' : 'results'}</p>
              {items.length ? <ProductGrid items={items} /> : <p>{slug && !groceries.some((p) => p.subcategory === slug) ? `No products yet in ${label(slug)}.` : 'No products match these filters.'}</p>}
            </section>
          ) : (
            <>
              <h2 className="shop-head">Shop by category</h2>
              {groceryCategories.filter((c) => groceries.some((p) => p.subcategory === c.slug)).map((c) => (
                <section key={c.slug} aria-label={c.label}>
                  <h3>{c.label} <Link className="link" to={`?type=${c.slug}`}>See all</Link></h3>
                  <ProductGrid items={groceries.filter((p) => p.subcategory === c.slug).slice(0, 4)} />
                </section>
              ))}
            </>
          )}
        </div>
      </div>
    </main>
  )
}
