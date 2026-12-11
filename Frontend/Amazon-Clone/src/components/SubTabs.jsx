import { Link } from 'react-router-dom'

// Filter links kept in the URL (`?type=slug`), so a tab can be bookmarked and survives a reload
export default function SubTabs({ tabs, active, label }) {
  const all = [{ slug: '', label: 'All' }, ...tabs]
  return (
    <nav className="subtabs" aria-label={label}>
      {all.map((t) => (
        <Link key={t.slug} to={t.slug ? `?type=${t.slug}` : '?'} aria-current={t.slug === active ? 'page' : undefined}>{t.label}</Link>
      ))}
    </nav>
  )
}
