import { useParams, useSearchParams } from 'react-router-dom'
import Notice from '../components/Notice'
import ProductGrid from '../components/ProductGrid'
import SubTabs from '../components/SubTabs'
import { sections } from '../data/navigation'
import usePageTitle from '../hooks/usePageTitle'

export default function Collection() {
  const { slug } = useParams()
  const [params] = useSearchParams()
  const section = sections.find((s) => s.slug === slug)
  usePageTitle(section?.label ?? 'Page not found')

  if (!section) return <Notice title="Page not found" message="The page you’re looking for doesn’t exist." />
  const all = section.list?.() ?? []
  // an unknown ?type= falls back to All instead of showing an empty page
  const active = section.tabs?.some((t) => t.slug === params.get('type')) ? params.get('type') : ''
  const items = active ? all.filter((p) => p.subcategory === active) : all
  if (!all.length) return <Notice title={section.label} message="This section isn’t available in the demo yet." cta="Back to home" />

  return (
    <main className="section">
      <h2>{section.label}</h2>
      {section.tabs && <SubTabs tabs={section.tabs} active={active} label={`${section.label} categories`} />}
      <ProductGrid items={items} />
    </main>
  )
}
