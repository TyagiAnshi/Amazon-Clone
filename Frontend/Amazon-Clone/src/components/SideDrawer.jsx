import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { drawerSections } from '../data/drawer'
import { currentUser } from '../store/selectors'
import { useStore } from '../store/useStore'

const FEW = 5

// The "All" menu: slides in from the left over a dark backdrop. Closes on a link, the X, the backdrop or Escape.
export default function SideDrawer({ onClose }) {
  const { state, actions } = useStore()
  const user = currentUser(state)
  const categories = useMemo(() => [...new Set(state.products.map((p) => p.category))].sort(), [state.products])
  const [all, setAll] = useState(false)
  const closeButton = useRef(null)

  useEffect(() => {
    closeButton.current?.focus()
    const onKey = (e) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])

  const signOut = async () => {
    if (await actions.signOut()) onClose()
  }
  const item = (to, label) => <Link key={to} to={to} onClick={onClose}>{label}</Link>

  return (
    <div className="drawer-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <aside className="drawer" role="dialog" aria-modal="true" aria-label="Browse menu">
        <header>
          <Link to={user ? '/account' : '/login'} onClick={onClose}><span aria-hidden="true">👤</span> Hello, {user ? user.name.split(' ')[0] : 'sign in'}</Link>
        </header>
        <button ref={closeButton} className="drawer-close" aria-label="Close menu" onClick={onClose}>✕</button>
        <nav>
          <section aria-label={drawerSections[0].title}>
            <h2>{drawerSections[0].title}</h2>
            {drawerSections[0].links.map(([label, to]) => item(to, label))}
          </section>
          <section aria-label="Shop by Category">
            <h2>Shop by Category</h2>
            {(all ? categories : categories.slice(0, FEW)).map((c) => item(`/search?q=${encodeURIComponent(c)}`, c))}
            {categories.length > FEW && <button className="plain" aria-expanded={all} onClick={() => setAll((v) => !v)}>{all ? 'See less ▴' : 'See all ▾'}</button>}
          </section>
          <section aria-label={drawerSections[1].title}>
            <h2>{drawerSections[1].title}</h2>
            {drawerSections[1].links.map(([label, to]) => item(to, label))}
          </section>
          <section aria-label="Help & Settings">
            <h2>Help & Settings</h2>
            {item('/customer-service', 'Customer Service')}
            {user ? item('/account', 'Your Account') : item('/login', 'Sign in')}
            {user && <button className="plain" onClick={signOut}>Sign Out</button>}
          </section>
        </nav>
      </aside>
    </div>
  )
}
