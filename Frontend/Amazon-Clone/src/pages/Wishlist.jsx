import Notice from '../components/Notice'
import ProductCard from '../components/ProductCard'
import { getProduct } from '../data/products'
import usePageTitle from '../hooks/usePageTitle'
import { actions } from '../store/reducer'
import { useStore } from '../store/useStore'

export default function Wishlist() {
  usePageTitle('Your Wish List')
  const { state, dispatch } = useStore()

  if (!state.wishlist.length) return <Notice title="Your Wish List is empty" message="Choose “Add to Wish List” on a product page to save it here." cta="Browse products" />

  return (
    <main className="section">
      <h2>Your Wish List</h2>
      <div className="grid">
        {state.wishlist.map(getProduct).map((p) => (
          <ProductCard key={p.id} {...p}>
            <button className="link plain" onClick={() => dispatch(actions.toggleWish(p.id))}>Remove from list</button>
          </ProductCard>
        ))}
      </div>
    </main>
  )
}
