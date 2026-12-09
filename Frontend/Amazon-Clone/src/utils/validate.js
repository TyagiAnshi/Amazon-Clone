export const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

// rules: { field: [(value, allValues) => boolean, 'message'] } -> { field: 'message' } for each failing field
export function validate(rules, values) {
  const errors = {}
  for (const [field, [isValid, message]] of Object.entries(rules)) {
    if (!isValid(values[field] ?? '', values)) errors[field] = message
  }
  return errors
}

// Form values as plain strings. Passwords are kept exactly as typed, everything else is trimmed.
export const formValues = (form) =>
  Object.fromEntries([...new FormData(form)].map(([k, v]) => [k, k.startsWith('password') || k === 'confirm' ? String(v) : String(v).trim()]))

export const without = (obj, key) => Object.fromEntries(Object.entries(obj).filter(([k]) => k !== key))
