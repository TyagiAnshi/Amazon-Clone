import { useState } from 'react'
import { payBanners, paySections, payShortcuts } from '../data/amazonPay'
import usePageTitle from '../hooks/usePageTitle'
import { formatPrice } from '../utils/formatPrice'

// A look-alike hub: no wallet or payment exists, so every tile only says so
export default function AmazonPay() {
  usePageTitle('Amazon Pay')
  const [notice, setNotice] = useState('')
  const soon = (name) => () => setNotice(`${name} isn’t available in the demo yet.`)

  return (
    <main className="pay">
      <h1 className="pay-head">Amazon <span>Pay</span></h1>
      {notice && <p className="info" role="status">{notice}</p>}
      <div className="pay-layout">
        <aside className="pay-card pay-balance" aria-label="Amazon Pay balance">
          <p><b>Amazon Pay Balance</b> <span className="pay-amount">{formatPrice(0)}</span></p>
          {payShortcuts.map(([icon, name]) => <button key={name} className="link plain" onClick={soon(name)}><span aria-hidden="true">{icon}</span> {name}</button>)}
        </aside>
        <div className="pay-main">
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
