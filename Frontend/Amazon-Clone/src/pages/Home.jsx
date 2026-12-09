import { Link } from 'react-router-dom'
import Card from '../components/Card'
import Img from '../components/Img'
import ProductGrid from '../components/ProductGrid'
import Row from '../components/Row'
import { products } from '../data/products'
import usePageTitle from '../hooks/usePageTitle'

const pick = (...ids) => ids.map((id) => products[id - 1])

const promos = [
  { title: 'Up to 70% off', sub: 'Audio & wearables', bg: '#ec6b2d', pattern: 'sunburst', items: pick(1) },
  { title: 'Min. 50% off', sub: 'Ultimate brand sale', bg: '#b72f33', pattern: 'dots', items: pick(3) },
  { title: 'Up to 30% off', sub: 'Smart home deals', bg: '#d6339d', pattern: 'rings', items: pick(6, 2, 13, 5) },
  { title: 'Delivered today', sub: 'Or overnight', bg: '#66d27a', pattern: 'grid', items: pick(4, 15, 11, 12) },
  { title: 'Starting ₹599', sub: 'Kitchen essentials', bg: '#169a8c', pattern: 'checks', items: pick(15) },
  { title: 'Up to 40% off', sub: 'Laptops & tablets', bg: '#4a4fd6', pattern: 'scallops', items: pick(8, 16, 2, 6) },
  { title: 'Bestsellers', sub: 'Sports & fitness', bg: '#d9820a', pattern: 'crosshatch', items: pick(12) },
]
const keepShopping = [pick(8), pick(10), pick(14), pick(16), pick(2), pick(5)]
const deals = ['Deals for you', 'Inspired by your history', 'Kitchen & Home', '4 stars and above', 'Electronics']

export default function Home() {
  usePageTitle('')
  return (
    <main>
      <section className="hero">
        <Link to={`/product/${products[7].id}`} className="banner">
          <h3>Holiday gift list</h3>
          <h1>Laptops<br />Under ₹90,000</h1>
          <Img src={products[7].image} alt={products[7].title} />
        </Link>
        <div className="hero-rows">
          <Row autoplay>{promos.map((p) => <Card key={p.title} {...p} />)}</Row>
          <Row className="small">
            {keepShopping.map((items, i) => (
              <Card key={i} title={i === 2 ? 'Deal for you' : 'Keep shopping for'} items={items} />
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
