import { Router } from 'express'
import { z } from 'zod'
import { HttpError } from '../middleware/errors.js'
import User from '../models/User.js'
import { addressBody, MAX_ADDRESSES } from '../rules.js'

const idParam = z.object({ id: z.string().regex(/^[0-9a-f]{24}$/i) })

// The default is the chosen one if it still exists, otherwise the first address
const publicList = (user) => {
  const chosen = user.addresses.find((a) => String(a._id) === String(user.defaultAddress)) ?? user.addresses[0]
  return { addresses: user.addresses.map((a) => ({ id: String(a._id), fullName: a.fullName, phone: a.phone, pincode: a.pincode, line1: a.line1, city: a.city, state: a.state, isDefault: a === chosen })) }
}
const gone = () => new HttpError(401, 'UNAUTHENTICATED', 'Please sign in.')

export default function addressRoutes() {
  const router = Router()

  router.get('/', async (req, res) => {
    const user = await User.findById(req.userId).lean()
    if (!user) throw gone()
    res.json(publicList(user))
  })

  // The limit is part of the update filter, so two simultaneous requests cannot pass it together
  router.post('/', async (req, res) => {
    const address = addressBody.parse(req.body)
    const user = await User.findOneAndUpdate({ _id: req.userId, [`addresses.${MAX_ADDRESSES - 1}`]: { $exists: false } }, { $push: { addresses: address } }, { returnDocument: 'after' }).lean()
    if (!user) throw new HttpError(400, 'ADDRESS_LIMIT', `You can save up to ${MAX_ADDRESSES} addresses.`)
    res.status(201).json(publicList(user))
  })

  // Matching on the user's own address list means another user's id is simply "not found"
  router.put('/:id/default', async (req, res) => {
    const { id } = idParam.parse(req.params)
    const user = await User.findOneAndUpdate({ _id: req.userId, 'addresses._id': id }, { $set: { defaultAddress: id } }, { returnDocument: 'after' }).lean()
    if (!user) throw new HttpError(404, 'NOT_FOUND', 'Address not found.')
    res.json(publicList(user))
  })

  router.delete('/:id', async (req, res) => {
    const { id } = idParam.parse(req.params)
    const user = await User.findByIdAndUpdate(req.userId, { $pull: { addresses: { _id: id } } }, { returnDocument: 'after' }).lean()
    if (!user) throw gone()
    res.json(publicList(user))
  })

  return router
}
