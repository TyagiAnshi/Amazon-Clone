import { useSearchParams } from 'react-router-dom'
import Notice from '../components/Notice'
import ProductGrid from '../components/ProductGrid'
import { products } from '../data/products'
import usePageTitle from '../hooks/usePageTitle'

export default function Search() {
  const [params] = useSearchParams()
  const q = (params.get('q') ?? '').trim().slice(0, 100)
  const needle = q.toLowerCase()
  const results = needle ? products.filter((p) => `${p.title} ${p.category}`.toLowerCase().includes(needle)) : products
  usePageTitle(q ? `Results for ${q}` : 'All products')

  if (!results.length) return <Notice title="No results found" message={`Nothing matches “${q}”. Try a different word.`} cta="Back to home" />

  return (
    <main className="section">
      <h2>{q ? `${results.length} ${results.length === 1 ? 'result' : 'results'} for “${q}”` : 'All products'}</h2>
      <ProductGrid items={results} />
    </main>
  )
}
