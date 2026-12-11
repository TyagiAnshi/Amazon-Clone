import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { PINCODE } from '../data/addressFields'
import { currentUser } from '../store/selectors'
import { useStore } from '../store/useStore'

// "Choose your location": the shopper's saved addresses, or any 6-digit pincode for this visit only
export default function LocationModal({ onClose }) {
  const { state, actions } = useStore()
  const user = currentUser(state)
  const [pin, setPin] = useState('')
  const [error, setError] = useState('')
  const closeButton = useRef(null)

  useEffect(() => {
    closeButton.current?.focus()
    const onKey = (e) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])

  const choose = async (id) => {
    if (await actions.chooseAddress(id)) onClose()
  }
  const apply = (e) => {
    e.preventDefault()
    if (!PINCODE.test(pin.trim())) return setError('Enter a valid 6-digit pincode.')
    actions.setPincode(pin.trim())
    onClose()
  }

  return (
    <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal" role="dialog" aria-modal="true" aria-labelledby="location-title">
        <header>
          <h2 id="location-title">Choose your location</h2>
          <button ref={closeButton} className="modal-close" aria-label="Close" onClick={onClose}>✕</button>
        </header>
        <p className="muted">Select a delivery location to see product availability and delivery options</p>
        {state.problem && <p className="error" role="alert">{state.problem}</p>}
        {user ? (
          <div className="address-list">
            {state.addresses.map((a) => (
              <button key={a.id} className={`address-choice${a.isDefault ? ' selected' : ''}`} aria-pressed={a.isDefault} onClick={() => choose(a.id)}>
                <b>{a.fullName}</b> {a.line1}, {a.city} {a.state} {a.pincode}
                {a.isDefault && <strong>Default address</strong>}
              </button>
            ))}
            <Link className="link" to="/addresses" onClick={onClose}>Add an address</Link>
          </div>
        ) : (
          <p><Link className="link" to="/login" onClick={onClose}>Sign in</Link> to see your saved addresses.</p>
        )}
        <p className="or">or enter an Indian pincode</p>
        <form className="pincode-form" noValidate onSubmit={apply}>
          <input aria-label="Pincode" aria-invalid={Boolean(error)} inputMode="numeric" maxLength={6} value={pin} onChange={(e) => { setPin(e.target.value); setError('') }} />
          <button className="btn">Apply</button>
        </form>
        {error && <p className="error" role="alert">{error}</p>}
      </div>
    </div>
  )
}
