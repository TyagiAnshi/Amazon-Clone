import { Navigate, useParams } from 'react-router-dom'
import Notice from '../components/Notice'
import ProductGrid from '../components/ProductGrid'
import { sections } from '../data/navigation'
import usePageTitle from '../hooks/usePageTitle'
import { useStore } from '../store/useStore'

export default function Collection() {
  const { slug } = useParams()
  const { state } = useStore()
  const section = sections.find((s) => s.slug === slug)
  usePageTitle(section?.label ?? 'Page not found')

  if (!section) return <Notice title="Page not found" message="The page you’re looking for doesn’t exist." />
  if (section.to) return <Navigate to={section.to} replace /> // old /c/ links still work
  const items = section.list?.(state.products) ?? []
  if (!items.length) return <Notice title={section.label} message="This section isn’t available in the demo yet." cta="Back to home" />

  return (
    <main className="section">
      <h2>{section.label}</h2>
      <ProductGrid items={items} />
    </main>
  )
}
