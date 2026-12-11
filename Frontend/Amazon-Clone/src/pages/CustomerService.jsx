import { useState } from 'react'
import { Link } from 'react-router-dom'
import Img from '../components/Img'
import { helpTopics } from '../data/help'
import usePageTitle from '../hooks/usePageTitle'
import { currentUser, findProduct, orderTotal } from '../store/selectors'
import { useStore } from '../store/useStore'
import { formatDate } from '../utils/formatDate'
import { formatPrice } from '../utils/formatPrice'

const TABS = ['Orders', 'Transactions on other apps', 'Subscriptions', 'Amazon devices', 'Digital content']
const PAGE = 4
const moreHelp = [['/account', '🔐', 'Login, address, security and privacy'], ['/amazon-pay', '💳', 'Amazon Pay: UPI, Pay Later, Gift cards, etc.'], ['/orders', '↩️', 'Returns and replacements']]

function OrderTile({ order }) {
  const [first, ...rest] = order.items
  const product = findProduct(useStore().state, first.id)
  return (
    <Link className="cs-tile" to={`/orders/${order.id}`}>
      <Img src={product?.image} alt="" />
      <span><b>{product?.title ?? first.title}{rest.length > 0 && ` + ${rest.length} more`}</b><small>Ordered on {formatDate(order.date)} | {formatPrice(orderTotal(order))}</small></span>
    </Link>
  )
}

export default function CustomerService() {
  usePageTitle('Customer Service')
  const { state } = useStore()
  const user = currentUser(state)
  const [tab, setTab] = useState(TABS[0])
  const [shown, setShown] = useState(PAGE)
  const [query, setQuery] = useState('')
  const [latest] = state.orders // newest first
  const needle = query.trim().toLowerCase()
  const topics = helpTopics.filter((t) => `${t.title} ${t.summary}`.toLowerCase().includes(needle))

  return (
    <main className="cs">
      <section className="cs-hero">
        <h1>Hi, {user ? user.name.split(' ')[0] : 'there'}</h1>
        <p>Thanks for being an Amazon customer.</p>
        <input type="search" aria-label="Search our help content" placeholder="Search our help content" maxLength={100} value={query} onChange={(e) => setQuery(e.target.value)} />
      </section>
      <div className="cs-layout">
        <div>
          <section className="cs-card">
            <h2>Get help with your order.</h2>
            {latest ? (
              <>
                <OrderTile order={latest} />
                <p className="muted">Arriving by {formatDate(latest.date, 3)}</p>
                <div className="cs-chips"><Link to={`/orders/${latest.id}`}>Track your package</Link><Link to="/orders">Something else</Link></div>
              </>
            ) : <p className="muted">{user ? 'You have no orders yet.' : <><Link className="link" to="/login" state={{ from: '/customer-service' }}>Sign in</Link> to get help with an order.</>}</p>}
          </section>
          <section className="cs-card">
            <h2>Need a quick answer on something?</h2>
            {topics.map((t) => <details key={t.title}><summary>{t.title}<small>{t.summary}</small></summary><p>{t.answer}</p></details>)}
            {!topics.length && <p className="muted">No help topics match “{query.trim()}”.</p>}
          </section>
        </div>
        <div>
          <section className="cs-card">
            <h2>What brings you here today?</h2>
            <div role="tablist" className="cs-tabs">
              {TABS.map((t) => <button key={t} role="tab" aria-selected={t === tab} onClick={() => { setTab(t); setShown(PAGE) }}>{t}</button>)}
            </div>
            {tab !== 'Orders' && <p className="muted">Nothing here yet.</p>}
            {tab === 'Orders' && !user && <p className="muted"><Link className="link" to="/login" state={{ from: '/customer-service' }}>Sign in</Link> to see your orders.</p>}
            {tab === 'Orders' && user && !state.orders.length && <p className="muted">You have no orders yet.</p>}
            {tab === 'Orders' && <div className="cs-grid">{state.orders.slice(0, shown).map((o) => <OrderTile key={o.id} order={o} />)}</div>}
            {tab === 'Orders' && shown < state.orders.length && <button className="link plain" onClick={() => setShown(shown + PAGE)}>Load more ›</button>}
          </section>
          <section className="cs-card">
            <h2>Can’t find what you’re looking for?</h2>
            <div className="cs-grid">{moreHelp.map(([to, icon, label]) => <Link key={to} className="cs-tile" to={to}><span aria-hidden="true">{icon}</span><b>{label}</b></Link>)}</div>
          </section>
        </div>
      </div>
    </main>
  )
}
