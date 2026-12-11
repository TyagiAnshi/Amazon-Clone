import { Link, useParams } from 'react-router-dom'
import BuyBox from '../components/BuyBox'
import FrequentlyBought from '../components/FrequentlyBought'
import Gallery from '../components/Gallery'
import Notice from '../components/Notice'
import ProductCard from '../components/ProductCard'
import Reviews from '../components/Reviews'
import Row from '../components/Row'
import Stars from '../components/Stars'
import { couponLive, couponPercent, couponPrice } from '../data/coupons'
import { ratingCount } from '../data/reviews'
import usePageTitle from '../hooks/usePageTitle'
import { usedCoupons } from '../store/selectors'
import { useStore } from '../store/useStore'
import { formatPrice } from '../utils/formatPrice'
import { discountPercent } from '../utils/pricing'

const tabs = [['top', 'Top'], ['about', 'About this item'], ['similar', 'Similar'], ['info', 'Product information'], ['reviews', 'Reviews']]
const perks = [['🚚', 'Free Delivery'], ['↩️', 'Easy Returns'], ['🔒', 'Secure transaction'], ['📦', 'Amazon Delivered']]

export default function Product() {
  const { id } = useParams()
  const { state } = useStore()
  const { products } = state
  // compare as strings so "1abc", "01" or "1.0" never match product 1
  const product = products.find((p) => String(p.id) === id)
  usePageTitle(product?.title)
  const used = usedCoupons(state)

  if (!product) return <Notice title="Product not found" message="We couldn’t find the product you’re looking for." cta="Continue shopping" />

  const { title, price, mrp, rating, category, description, warranty, shipping, returns, sku, dimensions } = product
  const off = discountPercent(product)
  const related = products.filter((p) => p.id !== product.id).sort((a, b) => (b.category === category) - (a.category === category))
  const offers = [
    ['Bank Offer', 'Flat 10% instant discount on select credit cards'],
    ['Cashback', '5% back with the Amazon Pay credit card'],
    ['No Cost EMI', `From ${formatPrice(Math.ceil(price / 6))}/month for 6 months`],
  ]
  const details = [['Category', category], ['SKU', sku], ['Dimensions (W x H x D)', dimensions], ['Warranty', warranty], ['Shipping', shipping], ['Return policy', returns]]

  // key resets the gallery, quantity and checkboxes when moving between products
  return (
    <main className="pdp" id="top" key={product.id}>
      <nav className="crumbs" aria-label="Breadcrumb">
        <Link to="/">Home</Link> › <Link to={`/search?q=${encodeURIComponent(category)}`}>{category}</Link> › <span>{title}</span>
      </nav>

      <div className="pdp-top">
        <Gallery images={product.gallery} alt={title} />

        <section>
          <h1>{title}</h1>
          <Link className="link" to={`/search?q=${encodeURIComponent(category)}`}>Visit the {category} store</Link>
          <p className="rating-line"><b>{rating.toFixed(1)}</b> <Stars rating={rating} /> <a className="link" href="#reviews">{ratingCount(product.id)} ratings</a></p>
          <hr />
          <p className="deal"><span className="off">-{off}%</span> <span className="price">{formatPrice(price)}</span></p>
          <p className="muted">M.R.P.: <s>{formatPrice(mrp)}</s></p>
          <p>Inclusive of all taxes</p>
          {couponLive(product) && (couponPercent(product, used) > 0
            ? <p className="muted">Coupon: {couponPercent(product, used)}% off is applied at checkout. You pay {formatPrice(couponPrice(product, used))}. One use per shopper.</p>
            : <p className="muted">You have already used this product’s coupon.</p>)}
          <hr />
          <h3>Offers</h3>
          <div className="offers">
            {offers.map(([name, text]) => <div key={name}><b>{name}</b><p>{text}</p></div>)}
          </div>
          <div className="perks">
            {perks.map(([icon, label]) => <span key={label}><i>{icon}</i>{label}</span>)}
          </div>
          <hr />
          <h3>Top highlights</h3>
          <ul className="ticks">
            {[warranty, shipping, returns].map((t) => <li key={t}>{t}</li>)}
          </ul>
        </section>

        <BuyBox product={product} />
      </div>

      <nav className="tabs" aria-label="Page sections">
        {tabs.map(([anchor, label]) => <a key={anchor} href={`#${anchor}`}>{label}</a>)}
      </nav>

      <section id="about" className="block">
        <h2>About this item</h2>
        <ul>
          {description.split(/(?<=\.)\s+/).filter(Boolean).map((s) => <li key={s}>{s}</li>)}
        </ul>
      </section>

      <FrequentlyBought items={[product, ...related.slice(0, 2)]} />

      <section id="similar" className="block">
        <h2>Customers who viewed this also viewed</h2>
        <Row>{related.slice(0, 10).map((p) => <ProductCard key={p.id} {...p} />)}</Row>
      </section>

      <section id="info" className="block">
        <h2>Product information</h2>
        <table>
          <tbody>
            {details.map(([k, v]) => <tr key={k}><th scope="row">{k}</th><td>{v}</td></tr>)}
          </tbody>
        </table>
      </section>

      <Reviews product={product} />
    </main>
  )
}
