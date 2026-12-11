import Notice from '../components/Notice'
import ProductCard from '../components/ProductCard'
import usePageTitle from '../hooks/usePageTitle'
import { findProduct } from '../store/selectors'
import { useStore } from '../store/useStore'

export default function Wishlist() {
  usePageTitle('Your Wish List')
  const { state, actions } = useStore()

  if (!state.wishlist.length) return <Notice title="Your Wish List is empty" message="Choose “Add to Wish List” on a product page to save it here." cta="Browse products" />

  return (
    <main className="section">
      <h2>Your Wish List</h2>
      <div className="grid">
        {state.wishlist.map((id) => findProduct(state, id)).filter(Boolean).map((p) => (
          <ProductCard key={p.id} {...p}>
            <button className="link plain" onClick={() => actions.wish(p.id, false)}>Remove from list</button>
          </ProductCard>
        ))}
      </div>
    </main>
  )
}
