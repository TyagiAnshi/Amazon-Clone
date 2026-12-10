const TIMEOUT_MS = 10000
const GENERIC = 'Something went wrong. Please try again.'

export class ApiError extends Error {
  constructor(status, code, message, fields = []) {
    super(message)
    this.status = status
    this.code = code
    this.fields = fields
  }
}

// One place for every call to the backend: same-origin cookies, a timeout, and one error type with a user-safe message.
// There are no automatic retries, because repeating a cart or order request could apply it twice.
export async function api(path, { method = 'GET', body } = {}) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS)
  let res
  try {
    res = await fetch(`/api${path}`, {
      method,
      credentials: 'same-origin',
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    })
  } catch {
    throw new ApiError(0, 'NETWORK', 'We can’t reach the server. Check your connection and try again.')
  } finally {
    clearTimeout(timer)
  }
  const data = res.status === 204 ? null : await res.json().catch(() => null)
  if (!res.ok) throw new ApiError(res.status, data?.error?.code ?? 'SERVER_ERROR', data?.error?.message ?? GENERIC, data?.error?.fields)
  return data
}

// Turns an error into { fieldName: message } for a form. Errors that belong to no field go under `form`.
export function formErrors(err) {
  if (!(err instanceof ApiError)) return { form: GENERIC }
  if (err.fields.length) return Object.fromEntries(err.fields.map((f) => [f.field.replace(/^address\./, ''), f.message]))
  return { form: err.message }
}
