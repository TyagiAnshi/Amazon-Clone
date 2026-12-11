import { useState } from 'react'
import { formErrors } from '../api/client'
import { useStore } from '../store/useStore'
import { formatPrice } from '../utils/formatPrice'

// Promo code box for the order summary. The server decides the discount; `onApply` gets { code, off } or null.
export default function PromoCode({ applied, onApply }) {
  const { actions } = useStore()
  const [text, setText] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const apply = async () => {
    setBusy(true)
    setError('')
    try {
      const { code, off } = await actions.checkCode(text)
      onApply({ code, off })
    } catch (err) {
      onApply(null)
      setError(formErrors(err).form)
    } finally {
      setBusy(false)
    }
  }

  if (applied) return <p>Promo code <b>{applied.code}</b>: <b>−{formatPrice(applied.off)}</b> <button type="button" className="link plain" onClick={() => onApply(null)}>Remove</button></p>
  return (
    <div>
      <label>Promo code <input value={text} maxLength={30} onChange={(e) => setText(e.target.value)} /></label>{' '}
      <button type="button" className="btn" disabled={busy || !text.trim()} onClick={apply}>Apply</button>
      {error && <p className="error" role="alert">{error}</p>}
    </div>
  )
}
