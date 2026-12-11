import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { sections } from '../data/navigation'
import { cartCount, currentUser } from '../store/selectors'
import { useStore } from '../store/useStore'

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
  const user = currentUser(state)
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
        <NavItem top="Deliver to" bottom="📍 India" />
        <form className="search" role="search" onSubmit={onSearch}>
          <select aria-label="Search category"><option>All</option></select>
          <input key={q} name="q" defaultValue={q} maxLength={100} placeholder="Search Amazon.in" aria-label="Search Amazon.in" />
          <button aria-label="Search">🔍</button>
        </form>
        <NavItem top={user ? `Hello, ${user.name.split(' ')[0]}` : 'Hello, sign in'} bottom="Account & Lists ▾" to={user ? '/account' : '/login'} />
        <NavItem top="Returns" bottom="& Orders" to="/orders" />
        <Link to="/cart" className="cart" aria-label={`Cart, ${cartCount(state)} ${cartCount(state) === 1 ? 'item' : 'items'}`}>🛒 <b>Cart</b> <span>{cartCount(state)}</span></Link>
      </div>
      <nav className="subnav">
        <Link to="/search"><b>☰ All</b></Link>
        {sections.map((s) => <Link key={s.slug} to={s.to ?? `/c/${s.slug}`}>{s.label}</Link>)}
      </nav>
    </header>
  )
}
