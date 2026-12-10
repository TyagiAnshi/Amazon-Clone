import argon2 from 'argon2'
import { Router } from 'express'
import { rateLimit } from 'express-rate-limit'
import { z } from 'zod'
import { COOKIE, cookieOptions, requireAuth, signToken } from '../middleware/auth.js'
import { HttpError } from '../middleware/errors.js'
import User from '../models/User.js'

const email = z.string().trim().toLowerCase().max(120).pipe(z.email())
const password = z.string().min(8).max(128) // max stops very long inputs from being used to slow the server
const registerBody = z.strictObject({ name: z.string().trim().min(2).max(60), email, password })
const loginBody = z.strictObject({ email, password })

// Hash of a throwaway value, so a login for an unknown email takes about as long as a real one
const DUMMY_HASH = await argon2.hash('not-a-real-password')

const publicUser = (u) => ({ id: String(u._id), name: u.name, email: u.email })

export default function authRoutes(config, { limit = true } = {}) {
  const router = Router()
  const requireUser = requireAuth(config)
  if (limit) router.use(['/register', '/login'], rateLimit({ windowMs: 15 * 60 * 1000, limit: 20, standardHeaders: true, legacyHeaders: false, message: { error: { code: 'RATE_LIMITED', message: 'Too many attempts. Try again later.' } } }))

  const startSession = (res, user, status) => res.status(status).cookie(COOKIE, signToken(user._id, config.JWT_SECRET), cookieOptions(config)).json({ user: publicUser(user) })

  router.post('/register', async (req, res) => {
    const { name, email, password } = registerBody.parse(req.body)
    try {
      startSession(res, await User.create({ name, email, passwordHash: await argon2.hash(password) }), 201)
    } catch (err) {
      if (err?.code === 11000) throw new HttpError(409, 'EMAIL_TAKEN', 'An account with this email already exists.')
      throw err
    }
  })

  router.post('/login', async (req, res) => {
    const { email, password } = loginBody.parse(req.body)
    const user = await User.findOne({ email }).select('+passwordHash')
    const ok = await argon2.verify(user?.passwordHash ?? DUMMY_HASH, password)
    if (!user || !ok) throw new HttpError(401, 'BAD_CREDENTIALS', 'Incorrect email or password.')
    startSession(res, user, 200)
  })

  router.post('/logout', (req, res) => res.clearCookie(COOKIE, { ...cookieOptions(config), maxAge: undefined }).status(204).end())

  router.get('/me', requireUser, async (req, res) => {
    const user = await User.findById(req.userId)
    if (!user) throw new HttpError(401, 'UNAUTHENTICATED', 'Please sign in.')
    res.json({ user: publicUser(user) })
  })

  return router
}
