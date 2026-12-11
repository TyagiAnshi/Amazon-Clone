import { Link } from 'react-router-dom'
import Card from '../components/Card'
import Img from '../components/Img'
import ProductGrid from '../components/ProductGrid'
import Row from '../components/Row'
import usePageTitle from '../hooks/usePageTitle'
import { findProduct } from '../store/selectors'
import { useStore } from '../store/useStore'

// Product ids for each block, looked up in the store's catalogue when the page renders

const promos = [
  { title: 'Up to 70% off', sub: 'Audio & wearables', bg: '#ec6b2d', pattern: 'sunburst', ids: [1] },
  { title: 'Min. 50% off', sub: 'Ultimate brand sale', bg: '#b72f33', pattern: 'dots', ids: [3] },
  { title: 'Up to 30% off', sub: 'Smart home deals', bg: '#d6339d', pattern: 'rings', ids: [6, 2, 13, 5] },
  { title: 'Delivered today', sub: 'Or overnight', bg: '#66d27a', pattern: 'grid', ids: [4, 15, 11, 12] },
  { title: 'Starting ₹599', sub: 'Kitchen essentials', bg: '#169a8c', pattern: 'checks', ids: [15] },
  { title: 'Up to 40% off', sub: 'Laptops & tablets', bg: '#4a4fd6', pattern: 'scallops', ids: [8, 16, 2, 6] },
  { title: 'Bestsellers', sub: 'Sports & fitness', bg: '#d9820a', pattern: 'crosshatch', ids: [12] },
]
const keepShopping = [[8], [10], [14], [16], [2], [5]]
const deals = ['Deals for you', 'Inspired by your history', 'Kitchen & Home', '4 stars and above', 'Electronics']

export default function Home() {
  usePageTitle('')
  const { state } = useStore()
  const { products } = state
  const pick = (ids) => ids.map((id) => findProduct(state, id)).filter(Boolean)
  const banner = findProduct(state, 8)
  return (
    <main>
      <section className="hero">
        {banner && (
          <Link to={`/product/${banner.id}`} className="banner">
            <h3>Holiday gift list</h3>
            <h1>Laptops<br />Under ₹90,000</h1>
            <Img src={banner.image} alt={banner.title} />
          </Link>
        )}
        <div className="hero-rows">
          <Row autoplay>{promos.map(({ ids, ...p }) => <Card key={p.title} {...p} items={pick(ids)} />)}</Row>
          <Row className="small">
            {keepShopping.map((items, i) => (
              <Card key={i} title={i === 2 ? 'Deal for you' : 'Keep shopping for'} items={pick(items)} />
            ))}
          </Row>
        </div>
      </section>

      <section className="section">
        <h2>Recommended deals for you</h2>
        <Row>
          {deals.map((title, i) => <Card key={title} title={title} items={products.slice(i * 3, i * 3 + 4)} />)}
        </Row>
      </section>

      <section className="section">
        <h2>Popular products</h2>
        <ProductGrid items={products} />
      </section>
    </main>
  )
}
