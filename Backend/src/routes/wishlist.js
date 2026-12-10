import { Router } from 'express'
import { HttpError } from '../middleware/errors.js'
import Product from '../models/Product.js'
import User from '../models/User.js'
import { paramId } from '../rules.js'

const MAX_WISHLIST = 100

export default function wishlistRoutes() {
  const router = Router()

  router.get('/', async (req, res) => {
    const user = await User.findById(req.userId).lean()
    if (!user) throw new HttpError(401, 'UNAUTHENTICATED', 'Please sign in.')
    res.json({ wishlist: user.wishlist })
  })

  // $addToSet / $pull are atomic and idempotent, so repeated or simultaneous requests are safe
  router.put('/:productId', async (req, res) => {
    const { productId } = paramId.parse(req.params)
    if (!(await Product.exists({ id: productId }))) throw new HttpError(404, 'NOT_FOUND', 'Product not found.')
    const user = await User.findOneAndUpdate({ _id: req.userId, [`wishlist.${MAX_WISHLIST - 1}`]: { $exists: false } }, { $addToSet: { wishlist: productId } }, { returnDocument: 'after' }).lean()
    if (!user) throw new HttpError(400, 'WISHLIST_FULL', 'Your wish list is full.')
    res.json({ wishlist: user.wishlist })
  })

  router.delete('/:productId', async (req, res) => {
    const { productId } = paramId.parse(req.params)
    const user = await User.findByIdAndUpdate(req.userId, { $pull: { wishlist: productId } }, { returnDocument: 'after' }).lean()
    if (!user) throw new HttpError(401, 'UNAUTHENTICATED', 'Please sign in.')
    res.json({ wishlist: user.wishlist })
  })

  return router
}
