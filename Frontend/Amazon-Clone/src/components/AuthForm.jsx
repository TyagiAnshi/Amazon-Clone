import { useState } from 'react'
import { formValues, validate, without } from '../utils/validate'
import Field from './Field'

// Shared by Sign in and Register. onValid runs after the basic checks (it may be async) and may return field errors.
export default function AuthForm({ title, fields, rules, submitLabel, onValid, footer }) {
  const [errors, setErrors] = useState({})
  const [busy, setBusy] = useState(false)

  const onSubmit = async (e) => {
    e.preventDefault()
    const values = formValues(e.currentTarget)
    const found = validate(rules, values)
    if (Object.keys(found).length) return setErrors(found)
    setBusy(true)
    try {
      setErrors((await onValid(values)) ?? {})
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="auth">
      {/* method="post" keeps credentials out of the URL even if JS fails to load */}
      <form className="form" method="post" noValidate onSubmit={onSubmit} onChange={(e) => setErrors((prev) => without(prev, e.target.name))}>
        <h1>{title}</h1>
        {fields.map(({ name, label, ...input }) => (
          <Field key={name} name={name} label={label} error={errors[name]} maxLength={128} required {...input} />
        ))}
        {errors.form && <p className="error" role="alert">{errors.form}</p>}
        <button className="btn" disabled={busy}>{submitLabel}</button>
        {footer}
      </form>
    </main>
  )
}
