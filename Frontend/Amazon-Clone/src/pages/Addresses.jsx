import { useState } from 'react'
import Field from '../components/Field'
import { addressFields, addressRules } from '../data/addressFields'
import usePageTitle from '../hooks/usePageTitle'
import { formErrors } from '../api/client'
import { useStore } from '../store/useStore'
import { formValues, validate, without } from '../utils/validate'

const MAX_ADDRESSES = 10 // same limit as the server

export default function Addresses() {
  usePageTitle('Your Addresses')
  const { state, actions } = useStore()
  const [errors, setErrors] = useState({})
  const [busy, setBusy] = useState(false)
  const full = state.addresses.length >= MAX_ADDRESSES

  const onSubmit = async (e) => {
    e.preventDefault()
    const form = e.currentTarget
    const values = formValues(form)
    const found = validate(addressRules, values)
    setErrors(found)
    if (Object.keys(found).length) return
    setBusy(true)
    try {
      await actions.addAddress(Object.fromEntries(addressFields.map(({ name }) => [name, values[name]])))
      form.reset()
    } catch (err) {
      setErrors(formErrors(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="addresses">
      <h1>Your Addresses</h1>
      {state.addresses.length === 0 && <p>You have no saved addresses yet.</p>}
      <ul className="address-cards">
        {state.addresses.map((a) => (
          <li key={a.id} className={a.isDefault ? 'selected' : ''}>
            {a.isDefault && <strong>Default</strong>}
            <b>{a.fullName}</b>
            <span>{a.line1}<br />{a.city}, {a.state} {a.pincode}<br />Phone: {a.phone}</span>
            <div>
              {!a.isDefault && <button className="link plain" aria-label={`Set ${a.line1} as default`} onClick={() => actions.chooseAddress(a.id)}>Set as default</button>}
              <button className="link plain" aria-label={`Remove ${a.line1}`} onClick={() => actions.removeAddress(a.id)}>Remove</button>
            </div>
          </li>
        ))}
      </ul>
      {full ? <p className="muted">You can save up to {MAX_ADDRESSES} addresses. Remove one to add another.</p> : (
        <form className="form wide" noValidate onSubmit={onSubmit} onChange={(e) => setErrors((prev) => without(prev, e.target.name))}>
          <h2>Add an address</h2>
          {addressFields.map(({ name, label, ...input }) => <Field key={name} name={name} label={label} error={errors[name]} required {...input} />)}
          {errors.form && <p className="error" role="alert">{errors.form}</p>}
          <button className="btn" disabled={busy}>Add address</button>
        </form>
      )}
    </main>
  )
}
