import cookieParser from 'cookie-parser'
import cors from 'cors'
import express from 'express'
import helmet from 'helmet'
import { requireAuth } from './middleware/auth.js'
import { errorHandler, notFound } from './middleware/errors.js'
import addressRoutes from './routes/addresses.js'
import authRoutes from './routes/auth.js'
import cartRoutes from './routes/cart.js'
import { couponCheckRoutes, couponListRoutes } from './routes/coupons.js'
import orderRoutes from './routes/orders.js'
import productRoutes from './routes/products.js'
import reviewRoutes from './routes/reviews.js'
import walletRoutes from './routes/wallet.js'
import wishlistRoutes from './routes/wishlist.js'

// Built from config (not read from the environment here) so tests can create it with their own settings
export function createApp(config, options = {}) {
  const app = express()
  app.disable('x-powered-by')
  app.set('trust proxy', config.TRUST_PROXY)
  app.use(helmet())
  app.use(cors({ origin: config.CLIENT_ORIGIN, credentials: true }))
  app.use(express.json({ limit: '10kb' }))
  app.use(cookieParser())
  app.get('/api/health', (req, res) => res.json({ status: 'ok' }))
  app.use('/api/auth', authRoutes(config, options))
  const requireUser = requireAuth(config)
  app.use('/api/products/:productId/reviews', reviewRoutes(requireUser))
  app.use('/api/products', productRoutes)
  app.use('/api/addresses', requireUser, addressRoutes())
  app.use('/api/cart', requireUser, cartRoutes())
  app.use('/api/wishlist', requireUser, wishlistRoutes())
  app.use('/api/coupons', couponListRoutes())
  app.use('/api/coupons', requireUser, couponCheckRoutes())
  app.use('/api/wallet', requireUser, walletRoutes())
  app.use('/api/orders', requireUser, orderRoutes())
  app.use(notFound)
  app.use(errorHandler)
  return app
}
