import { useState } from 'react'
import { Link } from 'react-router-dom'
import { formErrors } from '../api/client'
import { payBanners, paySections, payShortcuts } from '../data/amazonPay'
import usePageTitle from '../hooks/usePageTitle'
import { currentUser } from '../store/selectors'
import { useStore } from '../store/useStore'
import { formatDate } from '../utils/formatDate'
import { formatPrice } from '../utils/formatPrice'

const REASONS = { topup: 'Money added', order: 'Order payment', refund: 'Refund' }

// Add money (demo: free and instant) and the statement, for a signed-in shopper
function Wallet({ wallet }) {
  const { actions } = useStore()
  const [amount, setAmount] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const submit = async (e) => {
    e.preventDefault()
    const rupees = Number(amount)
    if (!amount.trim() || !Number.isInteger(rupees)) return setError('Enter a whole number of rupees.')
    setBusy(true)
    setError('')
    try {
      await actions.topUp(rupees)
      setAmount('')
    } catch (err) {
      const found = formErrors(err)
      setError(found.form ?? found.amount) // the server's field message reads fine as the message
    } finally {
      setBusy(false)
    }
  }
  return (
    <section className="pay-card" aria-label="Add money">
      <h2>Add money</h2>
      <form noValidate onSubmit={submit}>
        <label>Amount (₹) <input inputMode="numeric" value={amount} onChange={(e) => setAmount(e.target.value)} /></label>{' '}
        <button className="btn" disabled={busy}>Add money</button>
        <p className="muted">Free and instant in this demo. Up to ₹10,000 at a time, ₹50,000 in total.</p>
        {error && <p className="error" role="alert">{error}</p>}
      </form>
      <h2>Statement</h2>
      {wallet.transactions.length ? (
        <ul aria-label="Statement">
          {wallet.transactions.map((t) => (
            <li key={t.id}>{formatDate(t.date)} · {REASONS[t.reason]}{t.orderId && <> (<Link className="link" to={`/orders/${t.orderId}`}>{t.orderId}</Link>)</>}: <b>{t.kind === 'credit' ? '+' : '−'}{formatPrice(t.amount)}</b> · Balance {formatPrice(t.balanceAfter)}</li>
          ))}
        </ul>
      ) : <p className="muted">No transactions yet.</p>}
    </section>
  )
}

// The wallet is real (balance, top-up, statement); the other tiles only say they are not available
export default function AmazonPay() {
  usePageTitle('Amazon Pay')
  const { state } = useStore()
  const signedIn = Boolean(currentUser(state))
  const [notice, setNotice] = useState('')
  const soon = (name) => () => setNotice(`${name} isn’t available in the demo yet.`)

  return (
    <main className="pay">
      <h1 className="pay-head">Amazon <span>Pay</span></h1>
      {notice && <p className="info" role="status">{notice}</p>}
      <div className="pay-layout">
        <aside className="pay-card pay-balance" aria-label="Amazon Pay balance">
          <p><b>Amazon Pay Balance</b> <span className="pay-amount">{formatPrice(state.wallet.balance)}</span></p>
          {!signedIn && <p className="muted"><Link className="link" to="/login" state={{ from: '/amazon-pay' }}>Sign in</Link> to add money and pay with your balance.</p>}
          {payShortcuts.filter(([, name]) => name !== 'Add Money').map(([icon, name]) => <button key={name} className="link plain" onClick={soon(name)}><span aria-hidden="true">{icon}</span> {name}</button>)}
        </aside>
        <div className="pay-main">
          {signedIn && <Wallet wallet={state.wallet} />}
          {paySections.map((s) => (
            <section className="pay-card" key={s.title}>
              <h2>{s.title}</h2>
              <div className="pay-tiles">
                {s.tiles.map(([icon, name]) => <button key={name} className="pay-tile" onClick={soon(name)}><span aria-hidden="true">{icon}</span>{name}</button>)}
              </div>
            </section>
          ))}
          {payBanners.map((b) => <button key={b} className="pay-banner" onClick={soon(b)}>{b}</button>)}
        </div>
      </div>
    </main>
  )
}
