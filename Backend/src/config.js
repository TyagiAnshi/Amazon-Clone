import { z } from 'zod'

const schema = z.object({
  MONGODB_URI: z.string().min(1),
  JWT_SECRET: z.string().min(32, 'must be at least 32 characters'),
  CLIENT_ORIGIN: z.url(),
  PORT: z.coerce.number().int().min(1).max(65535).default(4000),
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
