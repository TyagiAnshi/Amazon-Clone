import { useId } from 'react'

// The error sits beside the label, not inside it, so it is not read as part of the field's name
export default function Field({ label, error, ...input }) {
  const errorId = useId()
  return (
    <div className="field">
      <label>
        {label}
        <input aria-invalid={Boolean(error)} aria-describedby={error ? errorId : undefined} {...input} />
      </label>
      {error && <span id={errorId} className="error" role="alert">{error}</span>}
    </div>
  )
}
