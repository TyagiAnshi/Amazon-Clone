import { Router } from 'express'
import { z } from 'zod'
import { addToCart, editCart, productsById } from '../cart.js'
import { HttpError } from '../middleware/errors.js'
import { maxQty, paramId, productId } from '../rules.js'

const qty = z.number().int().min(1).max(10)
const addBody = z.strictObject({ items: z.array(z.strictObject({ productId, qty })).min(1).max(20) })
const setBody = z.strictObject({ qty })

export default function cartRoutes() {
  const router = Router()

  router.get('/', async (req, res) => res.json({ cart: await editCart(req.userId, (cart) => cart) }))

  // One endpoint for "add to cart" and "add all"; adding more of a product already in the cart increases its quantity
  router.post('/items', async (req, res) => {
    const { items } = addBody.parse(req.body)
    const products = await productsById(items.map((i) => i.productId))
    res.json({ cart: await editCart(req.userId, (cart) => addToCart(cart, items, products)) })
  })

  router.put('/items/:productId', async (req, res) => {
    const { productId } = paramId.parse(req.params)
    const { qty } = setBody.parse(req.body)
    const product = (await productsById([productId])).get(productId)
    if (!product) throw new HttpError(404, 'NOT_FOUND', 'Product not found.')
    res.json({
      cart: await editCart(req.userId, (cart) => {
        if (!cart.some((l) => l.productId === productId)) throw new HttpError(404, 'NOT_IN_CART', 'That product is not in your cart.')
        return cart.map((l) => (l.productId === productId ? { ...l, qty: Math.min(qty, maxQty(product)) } : l))
      }),
    })
  })

  router.delete('/items/:productId', async (req, res) => {
    const { productId } = paramId.parse(req.params)
    res.json({ cart: await editCart(req.userId, (cart) => cart.filter((l) => l.productId !== productId)) })
  })

  return router
}
