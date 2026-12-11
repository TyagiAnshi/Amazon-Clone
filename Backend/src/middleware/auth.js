import jwt from 'jsonwebtoken'
import { HttpError } from './errors.js'

export const COOKIE = 'token'
const MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000

export const signToken = (userId, secret) => jwt.sign({}, secret, { subject: String(userId), expiresIn: '7d', algorithm: 'HS256' })

// httpOnly keeps the token out of reach of page scripts; sameSite blocks cross-site form posts
export const cookieOptions = (config) => ({ httpOnly: true, sameSite: 'lax', secure: config.NODE_ENV === 'production', maxAge: MAX_AGE_MS, path: '/' })

// Deny by default: any missing, expired or tampered token is a 401
export const requireAuth = (config) => (req, res, next) => {
  try {
    req.userId = jwt.verify(req.cookies?.[COOKIE] ?? '', config.JWT_SECRET, { algorithms: ['HS256'] }).sub
    next()
  } catch {
    next(new HttpError(401, 'UNAUTHENTICATED', 'Please sign in.'))
  }
}
