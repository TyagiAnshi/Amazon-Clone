import { Router } from 'express'
import { z } from 'zod'
import { HttpError } from '../middleware/errors.js'
import Order from '../models/Order.js'
import Product from '../models/Product.js'
import Review from '../models/Review.js'
import User from '../models/User.js'
import { paramId } from '../rules.js'

const body = z.strictObject({ stars: z.number().int().min(1).max(5), headline: z.string().trim().min(3).max(80), body: z.string().trim().min(10).max(1000) })
const publicReview = (r) => ({ name: r.name, stars: r.stars, headline: r.headline, body: r.body, verified: Boolean(r.verified), date: r.updatedAt.toISOString() })

// Mounted at /api/products/:productId/reviews. `requireUser` guards writes only; reading reviews is public.
export default function reviewRoutes(requireUser) {
  const router = Router({ mergeParams: true })

  router.get('/', async (req, res) => {
    const { productId } = paramId.parse(req.params)
    res.json({ reviews: (await Review.find({ productId }).sort({ updatedAt: -1 }).limit(100)).map(publicReview) })
  })

  // Saving again replaces the person's earlier review of the same product
  router.put('/', requireUser, async (req, res) => {
    const { productId } = paramId.parse(req.params)
    const fields = body.parse(req.body)
    if (!(await Product.exists({ id: productId }))) throw new HttpError(404, 'NOT_FOUND', 'Product not found.')
    const user = await User.findById(req.userId)
    if (!user) throw new HttpError(401, 'UNAUTHENTICATED', 'Please sign in.')
    // decided by the server from the shopper's own orders, never from the request
    const verified = Boolean(await Order.exists({ user: user._id, status: { $ne: 'cancelled' }, 'items.productId': productId }))
    const review = await Review.findOneAndUpdate({ productId, user: user._id }, { ...fields, name: user.name, verified }, { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true })
    res.json({ review: publicReview(review) })
  })

  return router
}
