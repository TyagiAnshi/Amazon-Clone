import { z } from 'zod'

// A line like `PORT=` in .env arrives as '' (not unset); treat it as unset so the default applies
const blankIsUnset = (v) => (v === '' ? undefined : v)

const schema = z.object({
  MONGODB_URI: z.string().min(1),
  JWT_SECRET: z.string().min(32, 'must be at least 32 characters'),
  CLIENT_ORIGIN: z.url(),
  PORT: z.preprocess(blankIsUnset, z.coerce.number().int().min(1).max(65535).default(4000)),
  // How many reverse proxies sit in front of the API (0 = none). Needed so the sign-in rate limit sees each visitor's own IP.
  TRUST_PROXY: z.preprocess(blankIsUnset, z.coerce.number().int().min(0).max(5).default(0)),
  NODE_ENV: z.string().default('development'),
})

// Fails at start-up with the names of the bad variables (never their values), so a wrong setup is caught early.
export function loadConfig(env = process.env) {
  const result = schema.safeParse(env)
  if (!result.success) {
    const names = [...new Set(result.error.issues.map((i) => i.path.join('.')))]
    throw new Error(`Invalid environment configuration: ${names.join(', ')}`)
  }
  return result.data
}
