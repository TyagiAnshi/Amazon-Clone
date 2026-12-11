import { useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import Img from '../components/Img'
import usePageTitle from '../hooks/usePageTitle'
import { currentUser, defaultAddress, findProduct } from '../store/selectors'
import { useStore } from '../store/useStore'

const quickLinks = [['/customer-service', 'Customer Service'], ['/orders', 'Your Orders'], ['/wishlist', 'Your Wish List'], ['/addresses', 'Your Addresses'], ['/coupons', 'Coupons']]

function OrderCard({ order }) {
  const { state } = useStore()
  const count = order.items.reduce((n, i) => n + i.qty, 0)
  const shown = order.items.slice(0, 3).map((i) => findProduct(state, i.id)).filter(Boolean)
  return (
    <Link className="acct-card" to={`/orders/${order.id}`} aria-label={`Order ${order.id}, ${count} ${count === 1 ? 'item' : 'items'}`}>
      <div className="acct-thumbs">
        {shown.map((p) => <Img key={p.id} src={p.image} alt="" />)}
        {order.items.length > 3 && <b>+{order.items.length - 3}</b>}
      </div>
      <span>{count} {count === 1 ? 'item' : 'items'}</span>
    </Link>
  )
}

export default function Account() {
  usePageTitle('Your Account')
  const { state, actions } = useStore()
  const [leaving, setLeaving] = useState(false)
  const user = currentUser(state)

  // one redirect only: home after signing out here, otherwise to Sign in and back
  if (!user) return <Navigate to={leaving ? '/' : '/login'} state={leaving ? null : { from: '/account' }} replace />

  const signOut = async () => {
    setLeaving(true)
    if (!(await actions.signOut())) setLeaving(false) // still signed in; the banner says why
  }
  const first = user.name.split(' ')[0]
  const listCover = findProduct(state, state.wishlist[0])
  const address = defaultAddress(state)

  return (
    <main className="account-page">
      <aside>
        <h1><span className="avatar" aria-hidden="true">{first[0].toUpperCase()}</span> Hello, {first}</h1>
        <p className="muted">{user.email}</p>
        <nav aria-label="Quick links">
          <h2>Quick links</h2>
          {quickLinks.map(([to, label]) => <Link key={to} className="link" to={to}>{label}</Link>)}
        </nav>
        <button className="btn" onClick={signOut}>Sign out</button>
      </aside>
      <div>
        <section aria-label="Your Orders">
          <h2><Link to="/orders">Your Orders ›</Link></h2>
          {state.orders.length ? <div className="acct-row">{state.orders.slice(0, 8).map((o) => <OrderCard key={o.id} order={o} />)}</div> : <p>You have not placed any orders yet.</p>}
        </section>
        <section aria-label="Lists">
          <h2><Link to="/wishlist">Lists & Registries ›</Link></h2>
          <div className="acct-row">
            <Link className="acct-card" to="/wishlist">
              <div className="acct-thumbs">{listCover ? <Img src={listCover.image} alt="" /> : <span aria-hidden="true">♡</span>}</div>
              <b>Shopping List</b>
              <span>Private • default ({state.wishlist.length})</span>
            </Link>
          </div>
        </section>
        <section aria-label="Your Addresses">
          <h2><Link to="/addresses">Your Addresses ›</Link></h2>
          <div className="acct-row">
            <Link className="acct-card" to="/addresses">
              {address ? <span><b>{address.fullName}</b><br />{address.line1}, {address.city} {address.pincode}<br /><small>Default address</small></span> : <span>No saved address yet. Add one.</span>}
            </Link>
          </div>
        </section>
      </div>
    </main>
  )
}
