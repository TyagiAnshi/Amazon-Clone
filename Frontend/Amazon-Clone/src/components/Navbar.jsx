import { useCallback, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { sections } from '../data/navigation'
import { cartCount, deliverTo } from '../store/selectors'
import { useStore } from '../store/useStore'
import AccountMenu from './AccountMenu'
import LocationModal from './LocationModal'
import SideDrawer from './SideDrawer'

function NavItem({ top, bottom, to }) {
  const Tag = to ? Link : 'div'
  return (
    <Tag className="nav-item" to={to}>
      <small>{top}</small>
      <b>{bottom}</b>
    </Tag>
  )
}

export default function Navbar() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const { state } = useStore()
  const [locating, setLocating] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const where = deliverTo(state)
  const closeMenu = useCallback(() => setMenuOpen(false), [])
  const closeLocating = useCallback(() => setLocating(false), []) // stable, so the window keeps its focus while the store updates
  const q = params.get('q') ?? ''

  const onSearch = (e) => {
    e.preventDefault()
    const term = new FormData(e.currentTarget).get('q').trim()
    navigate(term ? `/search?q=${encodeURIComponent(term)}` : '/')
  }

  return (
    <header>
      <div className="navbar">
        <Link to="/" className="logo">amazon<small>.in</small></Link>
        <button className="nav-item deliver" onClick={() => setLocating(true)}>
          <small>Deliver to{where?.fullName ? ` ${where.fullName.split(' ')[0]}` : ''}</small>
          <b>📍 {where ? [where.city, where.pincode].filter(Boolean).join(' ') : 'India'}</b>
        </button>
        <form className="search" role="search" onSubmit={onSearch}>
          <select aria-label="Search category"><option>All</option></select>
          <input key={q} name="q" defaultValue={q} maxLength={100} placeholder="Search Amazon.in" aria-label="Search Amazon.in" />
          <button aria-label="Search">🔍</button>
        </form>
        <AccountMenu />
        <NavItem top="Returns" bottom="& Orders" to="/orders" />
        <Link to="/cart" className="cart" aria-label={`Cart, ${cartCount(state)} ${cartCount(state) === 1 ? 'item' : 'items'}`}>🛒 <b>Cart</b> <span>{cartCount(state)}</span></Link>
      </div>
      {menuOpen && <SideDrawer onClose={closeMenu} />}
      {locating && <LocationModal onClose={closeLocating} />}
      <nav className="subnav">
        <button className="all-menu" aria-haspopup="dialog" onClick={() => setMenuOpen(true)}><b>☰ All</b></button>
        {sections.map((s) => <Link key={s.slug} to={s.to ?? `/c/${s.slug}`}>{s.label}</Link>)}
      </nav>
    </header>
  )
}
