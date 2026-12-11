import { useEffect, useState } from 'react'
import { api } from '../api/client'
import { formatPrice } from '../utils/formatPrice'

// The promo codes anyone may try. Shows nothing if the list cannot be loaded (the product coupons still work).
export default function PromoCodes() {
  const [codes, setCodes] = useState([])
  useEffect(() => {
    let live = true
    api('/coupons').then((r) => live && setCodes(r.coupons)).catch((err) => console.warn('Promo codes not loaded:', err.message))
    return () => { live = false }
  }, [])
  if (!codes.length) return null
  return (
    <section aria-label="Promo codes">
      <h2>Promo codes</h2>
      <ul>
        {codes.map((c) => <li key={c.code}><b>{c.code}</b>: {c.percent}% off up to {formatPrice(c.maxOff)} on orders of {formatPrice(c.minOrder)} or more. Use it at checkout, once per account.</li>)}
      </ul>
    </section>
  )
}
