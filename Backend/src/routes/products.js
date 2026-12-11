import { Router } from 'express'
import { z } from 'zod'
import { HttpError } from '../middleware/errors.js'
import Product from '../models/Product.js'

const escapeRegExp = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const listQuery = z.object({ q: z.string().trim().max(100).optional(), category: z.string().trim().max(60).optional(), subcategory: z.string().trim().max(40).optional() })
const hidden = { _id: 0 } // the numeric `id` is the public identifier

const router = Router()

router.get('/', async (req, res) => {
  const { q, category, subcategory } = listQuery.parse(req.query)
  const filter = {}
  if (category) filter.category = category
  if (subcategory) filter.subcategory = subcategory
  if (q) filter.$or = ['title', 'category'].map((f) => ({ [f]: { $regex: escapeRegExp(q), $options: 'i' } }))
  res.json({ products: await Product.find(filter, hidden).sort({ id: 1 }).limit(100).lean() })
})

router.get('/:id', async (req, res) => {
  if (!/^[1-9]\d{0,8}$/.test(req.params.id)) throw new HttpError(404, 'NOT_FOUND', 'Product not found.')
  const product = await Product.findOne({ id: Number(req.params.id) }, hidden).lean()
  if (!product) throw new HttpError(404, 'NOT_FOUND', 'Product not found.')
  res.json({ product })
})

export default router
