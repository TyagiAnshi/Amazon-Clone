import { ZodError } from 'zod'

export class HttpError extends Error {
  constructor(status, code, message) {
    super(message)
    this.status = status
    this.code = code
  }
}

// One error shape everywhere: { error: { code, message } }. Technical detail goes to the log, never to the user.
export const notFound = (req, res) => res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Route not found.' } })

// Express needs the 4-argument signature to treat this as an error handler
// eslint-disable-next-line no-unused-vars -- `next` must stay so Express sees 4 arguments
export function errorHandler(err, req, res, next) {
  if (err instanceof HttpError) return res.status(err.status).json({ error: { code: err.code, message: err.message } })
  if (err instanceof ZodError) return res.status(400).json({ error: { code: 'INVALID_INPUT', message: 'Some fields are invalid.', fields: err.issues.map((i) => ({ field: i.path.join('.'), message: i.message })) } })
  if (err?.type === 'entity.parse.failed' || err?.type === 'entity.too.large') return res.status(400).json({ error: { code: 'INVALID_BODY', message: 'Request body is invalid.' } })
  console.error('Unhandled error:', err?.message)
  return res.status(500).json({ error: { code: 'SERVER_ERROR', message: 'Something went wrong. Please try again.' } })
}
