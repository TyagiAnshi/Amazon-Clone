import request from 'supertest'
import { MongoMemoryServer } from 'mongodb-memory-server'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { createApp } from './app.js'
import { loadConfig } from './config.js'
import { connect, disconnect } from './db.js'
import Coupon from './models/Coupon.js'
import Order from './models/Order.js'
import Product from './models/Product.js'
import Review from './models/Review.js'
import User from './models/User.js'
import WalletTxn from './models/WalletTxn.js'
import { products } from '../../Frontend/Amazon-Clone/src/data/products.js'

const env = { JWT_SECRET: 'x'.repeat(40), CLIENT_ORIGIN: 'http://localhost:5174', MONGODB_URI: 'unused' }
const address = { fullName: 'Asha Rao', phone: '9876543210', pincode: '110001', line1: '12 MG Road', city: 'Delhi', state: 'Delhi' }
let mongo, app

const signedIn = async (email = 'asha@example.com', name = 'Asha Rao') => {
  const agent = request.agent(app)
  await agent.post('/api/auth/register').send({ name, email, password: 'correct-horse' })
  return agent
}
const add = (agent, ...items) => agent.post('/api/cart/items').send({ items: items.map(([productId, qty]) => ({ productId, qty })) })
const stockOf = async (id) => (await Product.findOne({ id })).stock

beforeAll(async () => {
  mongo = await MongoMemoryServer.create()
  await connect(mongo.getUri())
  app = createApp(loadConfig(env), { limit: false })
}, 120000)
afterAll(async () => {
  await disconnect()
  await mongo.stop()
})
beforeEach(async () => {
  await Promise.all([User.deleteMany({}), Product.deleteMany({}), Order.deleteMany({}), Review.deleteMany({}), Coupon.deleteMany({}), WalletTxn.deleteMany({})])
  await Product.insertMany(products.map((p) => ({ ...p, couponEnds: new Date('2999-01-01') }))) // far future, so these tests never depend on today's date
  await Promise.all([User.init(), Review.init(), Order.init(), Coupon.init()]) // make sure unique indexes exist before concurrent writes
})

describe('every protected route denies signed-out requests', () => {
  it.each([['get', '/api/cart'], ['post', '/api/cart/items'], ['put', '/api/cart/items/1'], ['delete', '/api/cart/items/1'], ['get', '/api/wishlist'], ['put', '/api/wishlist/1'], ['delete', '/api/wishlist/1'], ['get', '/api/wallet'], ['post', '/api/wallet/topup'], ['post', '/api/coupons/check'], ['post', '/api/orders'], ['get', '/api/orders'], ['get', '/api/orders/ODABCDEF012345'], ['post', '/api/orders/ODABCDEF012345/cancel'], ['put', '/api/products/1/reviews'], ['get', '/api/addresses'], ['post', '/api/addresses'], ['put', '/api/addresses/aaaaaaaaaaaaaaaaaaaaaaaa/default'], ['delete', '/api/addresses/aaaaaaaaaaaaaaaaaaaaaaaa']])('%s %s', async (method, url) => {
    const res = await request(app)[method](url).send({})
    expect(res.status).toBe(401)
    expect(res.body.error.code).toBe('UNAUTHENTICATED')
  })
})

describe('cart', () => {
  it('adds, increases, caps at 10 and at the stock, and skips out-of-stock products', async () => {
    const a = await signedIn()
    expect((await add(a, [1, 2])).body.cart).toEqual([{ productId: 1, qty: 2 }])
    expect((await add(a, [1, 9])).body.cart).toEqual([{ productId: 1, qty: 10 }])
    await Product.updateOne({ id: 2 }, { stock: 3 })
    expect((await add(a, [2, 8])).body.cart).toContainEqual({ productId: 2, qty: 3 })
    await Product.updateOne({ id: 3 }, { stock: 0 })
    expect((await add(a, [3, 1])).body.cart.some((l) => l.productId === 3)).toBe(false)
    expect((await a.get('/api/cart')).body.cart).toHaveLength(2)
  })

  it('adds several products at once ("Add all")', async () => {
    const a = await signedIn()
    expect((await add(a, [1, 1], [2, 1], [3, 1])).body.cart).toHaveLength(3)
  })

  it('rejects bad input and unknown products, and changes nothing', async () => {
    const a = await signedIn()
    for (const items of [[], [{ productId: 1, qty: 0 }], [{ productId: 1, qty: 11 }], [{ productId: 1.5, qty: 1 }], [{ productId: '1', qty: 1 }], [{ productId: 1, qty: 1, price: 1 }]]) {
      expect((await a.post('/api/cart/items').send({ items })).status).toBe(400)
    }
    expect((await add(a, [1, 1], [999, 1])).status).toBe(404)
    expect((await a.get('/api/cart')).body.cart).toEqual([])
  })

  it('sets and removes quantities', async () => {
    const a = await signedIn()
    await add(a, [1, 1])
    expect((await a.put('/api/cart/items/1').send({ qty: 4 })).body.cart).toEqual([{ productId: 1, qty: 4 }])
    expect((await a.put('/api/cart/items/1').send({ qty: 10 })).body.cart[0].qty).toBe(10)
    expect((await a.put('/api/cart/items/2').send({ qty: 1 })).body.error.code).toBe('NOT_IN_CART')
    expect((await a.put('/api/cart/items/999').send({ qty: 1 })).status).toBe(404)
    for (const id of ['1abc', '0x10', '1e3', '0']) expect((await a.put(`/api/cart/items/${id}`).send({ qty: 1 })).status).toBe(400)
    expect((await a.delete('/api/cart/items/1')).body.cart).toEqual([])
    expect((await a.delete('/api/cart/items/1')).status).toBe(200) // removing twice is harmless
  })

  it('keeps carts separate per user and survives simultaneous edits', async () => {
    const a = await signedIn()
    const b = await signedIn('ben@example.com', 'Ben Roy')
    await add(a, [1, 1])
    expect((await b.get('/api/cart')).body.cart).toEqual([])
    const results = await Promise.all([add(a, [2, 1]), add(a, [3, 1])])
    expect(results.map((r) => r.status).sort()).toEqual(expect.arrayContaining([200]))
    const ids = (await a.get('/api/cart')).body.cart.map((l) => l.productId)
    // every request that answered 200 must be in the cart (nothing is silently lost)
    results.forEach((r, i) => r.status === 200 && expect(ids).toContain(i + 2))
  })
})

describe('wish list', () => {
  it('adds once, removes, and rejects unknown or malformed ids', async () => {
    const a = await signedIn()
    expect((await a.put('/api/wishlist/3')).body.wishlist).toEqual([3])
    expect((await a.put('/api/wishlist/3')).body.wishlist).toEqual([3])
    expect((await a.put('/api/wishlist/999')).status).toBe(404)
    expect((await a.put('/api/wishlist/abc')).status).toBe(400)
    expect((await a.delete('/api/wishlist/3')).body.wishlist).toEqual([])
    expect((await a.get('/api/wishlist')).body.wishlist).toEqual([])
  })
})

describe('orders', () => {
  it('uses database prices, takes stock, clears the cart and records the order', async () => {
    const a = await signedIn()
    const before = await stockOf(1)
    await add(a, [1, 2])
    const res = await a.post('/api/orders').send({ payment: 'cod', address })
    expect(res.status).toBe(201)
    expect(res.body.order).toMatchObject({ payment: 'cod', items: [{ id: 1, title: 'Apple AirPods Max', qty: 2, price: 56905, couponPercent: 5 }] })
    expect(res.body.order.id).toMatch(/^OD[0-9A-F]{12}$/)
    expect(await stockOf(1)).toBe(before - 2)
    expect((await a.get('/api/cart')).body.cart).toEqual([])
    expect((await a.get('/api/orders')).body.orders).toHaveLength(1)
    expect((await a.get(`/api/orders/${res.body.order.id}`)).body.order.items[0].price).toBe(56905)
  })

  it('applies each product\'s coupon at the server, and none when it has none', async () => {
    const a = await signedIn()
    await add(a, [2, 1], [3, 1], [4, 1])
    const { body } = await a.post('/api/orders').send({ payment: 'cod', address })
    expect(body.order.items.map((i) => [i.id, i.price, i.couponPercent])).toEqual([[2, 22410, 10], [3, 1699, 15], [4, 1499, 0]])
  })

  it('gives a product\'s coupon once per shopper, and a different shopper still gets it', async () => {
    const a = await signedIn()
    await add(a, [2, 1])
    expect((await a.post('/api/orders').send({ payment: 'cod', address })).body.order.items[0]).toMatchObject({ price: 22410, couponPercent: 10 })
    await add(a, [2, 1], [3, 1])
    const second = (await a.post('/api/orders').send({ payment: 'cod', address })).body.order.items
    expect(second.map((i) => [i.id, i.price, i.couponPercent])).toEqual([[2, 24900, 0], [3, 1699, 15]])
    const b = await signedIn('ben@example.com', 'Ben Rao')
    await add(b, [2, 1])
    expect((await b.post('/api/orders').send({ payment: 'cod', address })).body.order.items[0].price).toBe(22410)
  })

  it('charges the full price once a coupon has ended', async () => {
    await Product.updateOne({ id: 2 }, { couponEnds: new Date('2020-01-01') })
    const a = await signedIn()
    await add(a, [2, 1])
    expect((await a.post('/api/orders').send({ payment: 'cod', address })).body.order.items[0]).toMatchObject({ price: 24900, couponPercent: 0 })
  })

  it('keeps the price paid even if the catalogue price changes later', async () => {
    const a = await signedIn()
    await add(a, [1, 1])
    const { body } = await a.post('/api/orders').send({ payment: 'upi', address })
    await Product.updateOne({ id: 1 }, { price: 1 })
    expect((await a.get(`/api/orders/${body.order.id}`)).body.order.items[0].price).toBe(56905)
  })

  it('refuses an empty cart, client-supplied prices, bad addresses and bad payments', async () => {
    const a = await signedIn()
    expect((await a.post('/api/orders').send({ payment: 'cod', address })).body.error.code).toBe('CART_EMPTY')
    await add(a, [1, 1])
    expect((await a.post('/api/orders').send({ payment: 'cod', address, items: [{ productId: 1, price: 1 }] })).status).toBe(400)
    expect((await a.post('/api/orders').send({ payment: 'bitcoin', address })).status).toBe(400)
    const bad = await a.post('/api/orders').send({ payment: 'cod', address: { ...address, phone: '12345', pincode: '000000' } })
    expect(bad.status).toBe(400)
    expect(bad.body.error.fields.map((f) => f.field)).toEqual(expect.arrayContaining(['address.phone', 'address.pincode']))
    expect(await Order.countDocuments()).toBe(0)
  })

  it('only shows a user their own orders', async () => {
    const a = await signedIn()
    const b = await signedIn('ben@example.com', 'Ben Roy')
    await add(a, [1, 1])
    const { body } = await a.post('/api/orders').send({ payment: 'cod', address })
    expect((await b.get(`/api/orders/${body.order.id}`)).status).toBe(404)
    expect((await b.get('/api/orders')).body.orders).toEqual([])
    for (const id of ['nope', '%27%20OR%201=1', 'OD' + 'Z'.repeat(12)]) expect((await a.get(`/api/orders/${id}`)).status).toBe(404)
  })

  it('creates only one order when the button is pressed twice at once', async () => {
    const a = await signedIn()
    await add(a, [1, 1])
    const before = await stockOf(1)
    const results = await Promise.all([a.post('/api/orders').send({ payment: 'cod', address }), a.post('/api/orders').send({ payment: 'cod', address })])
    expect(results.map((r) => r.status).sort()).toEqual([201, 400]) // one order, the other sees an empty cart
    expect(await Order.countDocuments()).toBe(1)
    expect(await stockOf(1)).toBe(before - 1)
  })

  it('gives the last unit to one buyer and puts back stock taken for the other', async () => {
    const a = await signedIn()
    const b = await signedIn('ben@example.com', 'Ben Roy')
    await Promise.all([a, b].map((u) => add(u, [1, 1], [2, 1])))
    const stock1 = await stockOf(1)
    await Product.updateOne({ id: 2 }, { stock: 1 })
    const results = await Promise.all([a, b].map((u) => u.post('/api/orders').send({ payment: 'cod', address })))
    expect(results.map((r) => r.status).sort()).toEqual([201, 409])
    expect(await stockOf(2)).toBe(0)
    expect(await stockOf(1)).toBe(stock1 - 1) // the loser's unit of product 1 was put back
    expect(await Order.countDocuments()).toBe(1)
    const loser = results[0].status === 409 ? a : b
    expect((await loser.get('/api/cart')).body.cart).toHaveLength(2) // a refused order gives the cart back
  })
})

describe('reviews', () => {
  const review = { stars: 5, headline: 'Great sound', body: '<b>Loved</b> every minute of it' }

  it('is readable by anyone, writable by signed-in users, one per person per product', async () => {
    expect((await request(app).get('/api/products/1/reviews')).body.reviews).toEqual([])
    const a = await signedIn()
    const saved = await a.put('/api/products/1/reviews').send(review)
    expect(saved.status).toBe(200)
    expect(saved.body.review).toMatchObject({ name: 'Asha Rao', stars: 5, body: review.body }) // text stays text
    await a.put('/api/products/1/reviews').send({ ...review, stars: 3, headline: 'Updated view' })
    const list = (await request(app).get('/api/products/1/reviews')).body.reviews
    expect(list).toHaveLength(1)
    expect(list[0]).toMatchObject({ stars: 3, headline: 'Updated view' })
    expect(JSON.stringify(list)).not.toMatch(/email|user/i)
  })

  it('validates input and the product, and ignores any name sent by the client', async () => {
    const a = await signedIn()
    for (const bad of [{ ...review, stars: 6 }, { ...review, stars: 4.5 }, { ...review, headline: 'x' }, { ...review, body: 'short' }, { ...review, name: 'Admin' }, { ...review, body: 'x'.repeat(1001) }]) {
      expect((await a.put('/api/products/1/reviews').send(bad)).status).toBe(400)
    }
    expect((await a.put('/api/products/999/reviews').send(review)).status).toBe(404)
    expect((await request(app).get('/api/products/abc/reviews')).status).toBe(400)
    expect(await Review.countDocuments()).toBe(0)
  })
})

describe('saved addresses', () => {
  const home = { ...address, line1: '12 MG Road' }
  const work = { ...address, fullName: 'Asha Work', line1: '5 Sector 62', city: 'Noida', state: 'Uttar Pradesh', pincode: '201309' }

  it('starts empty, makes the first address the default, and lets the shopper choose another', async () => {
    const a = await signedIn()
    expect((await a.get('/api/addresses')).body).toEqual({ addresses: [] })
    const first = (await a.post('/api/addresses').send(home)).body.addresses
    expect(first).toHaveLength(1)
    expect(first[0]).toMatchObject({ ...home, isDefault: true })
    const both = (await a.post('/api/addresses').send(work)).body.addresses
    expect(both.map((x) => x.isDefault)).toEqual([true, false])
    const chosen = (await a.put(`/api/addresses/${both[1].id}/default`)).body.addresses
    expect(chosen.map((x) => x.isDefault)).toEqual([false, true])
    expect((await a.get('/api/addresses')).body.addresses[1].isDefault).toBe(true)
  })

  it('falls back to the first address when the default is deleted, and deleting twice is harmless', async () => {
    const a = await signedIn()
    await a.post('/api/addresses').send(home)
    const list = (await a.post('/api/addresses').send(work)).body.addresses
    await a.put(`/api/addresses/${list[1].id}/default`)
    const after = (await a.delete(`/api/addresses/${list[1].id}`)).body.addresses
    expect(after.map((x) => [x.line1, x.isDefault])).toEqual([['12 MG Road', true]])
    expect((await a.delete(`/api/addresses/${list[1].id}`)).status).toBe(200)
  })

  it('rejects bad input, unknown fields, malformed ids and more than 10 addresses', async () => {
    const a = await signedIn()
    for (const bad of [{}, { ...home, pincode: '12' }, { ...home, phone: '123' }, { ...home, extra: 1 }, { ...home, fullName: 'A' }]) {
      expect((await a.post('/api/addresses').send(bad)).status).toBe(400)
    }
    expect((await a.put('/api/addresses/not-an-id/default')).status).toBe(400)
    expect((await a.put('/api/addresses/aaaaaaaaaaaaaaaaaaaaaaaa/default')).status).toBe(404)
    for (let i = 0; i < 10; i++) expect((await a.post('/api/addresses').send(home)).status).toBe(201)
    const full = await a.post('/api/addresses').send(home)
    expect(full.status).toBe(400)
    expect(full.body.error.code).toBe('ADDRESS_LIMIT')
  })

  it('keeps each shopper\'s addresses private', async () => {
    const a = await signedIn()
    const mine = (await a.post('/api/addresses').send(home)).body.addresses[0]
    const b = await signedIn('ben@example.com', 'Ben Rao')
    expect((await b.get('/api/addresses')).body.addresses).toEqual([])
    expect((await b.put(`/api/addresses/${mine.id}/default`)).status).toBe(404)
    await b.delete(`/api/addresses/${mine.id}`)
    expect((await a.get('/api/addresses')).body.addresses).toHaveLength(1)
  })
})

describe('order cancellation', () => {
  const place = async (a, ...items) => {
    await add(a, ...items)
    return (await a.post('/api/orders').send({ payment: 'cod', address })).body.order
  }

  it('starts as placed, can be cancelled once, and puts the stock back exactly once', async () => {
    const a = await signedIn()
    const before = await stockOf(1)
    const order = await place(a, [1, 2])
    expect(order.status).toBe('placed')
    expect(await stockOf(1)).toBe(before - 2)
    const res = await a.post(`/api/orders/${order.id}/cancel`)
    expect(res.status).toBe(200)
    expect(res.body.order).toMatchObject({ id: order.id, status: 'cancelled' })
    expect(await stockOf(1)).toBe(before)
    expect((await a.post(`/api/orders/${order.id}/cancel`)).body.order.status).toBe('cancelled')
    expect(await stockOf(1)).toBe(before) // the second request restored nothing
    expect((await a.get('/api/orders')).body.orders[0].status).toBe('cancelled')
  })

  it('two simultaneous cancels still restore the stock once', async () => {
    const a = await signedIn()
    const before = await stockOf(2)
    const order = await place(a, [2, 3])
    await Promise.all([a.post(`/api/orders/${order.id}/cancel`), a.post(`/api/orders/${order.id}/cancel`)])
    expect(await stockOf(2)).toBe(before)
  })

  it('treats another shopper\'s order, a malformed id and an unknown id as not found', async () => {
    const a = await signedIn()
    const order = await place(a, [1, 1])
    const b = await signedIn('ben@example.com', 'Ben Rao')
    expect((await b.post(`/api/orders/${order.id}/cancel`)).status).toBe(404)
    expect((await a.get(`/api/orders/${order.id}`)).body.order.status).toBe('placed')
    expect((await a.post('/api/orders/not-an-id/cancel')).status).toBe(404)
    expect((await a.post('/api/orders/OD000000000000/cancel')).status).toBe(404)
  })

  it('frees the product\'s coupon again after a cancel', async () => {
    const a = await signedIn()
    const first = await place(a, [2, 1])
    expect(first.items[0].couponPercent).toBe(10)
    expect((await place(a, [2, 1])).items[0].couponPercent).toBe(0) // used up by the first order
    await a.post(`/api/orders/${first.id}/cancel`)
    expect((await place(a, [2, 1])).items[0].couponPercent).toBe(10)
  })
})

describe('verified purchase reviews', () => {
  const review = { stars: 5, headline: 'Great sound', body: 'Loved every minute of it' }

  it('marks a review verified only when the writer has an order for the product', async () => {
    const a = await signedIn()
    expect((await a.put('/api/products/1/reviews').send(review)).body.review.verified).toBe(false)
    await add(a, [1, 1])
    await a.post('/api/orders').send({ payment: 'cod', address })
    expect((await a.put('/api/products/1/reviews').send(review)).body.review.verified).toBe(true)
    expect((await a.put('/api/products/2/reviews').send(review)).body.review.verified).toBe(false) // never ordered
    expect((await request(app).get('/api/products/1/reviews')).body.reviews[0].verified).toBe(true)
  })

  it('does not count a cancelled order, and ignores a verified flag sent by the client', async () => {
    const a = await signedIn()
    await add(a, [1, 1])
    const order = (await a.post('/api/orders').send({ payment: 'cod', address })).body.order
    await a.post(`/api/orders/${order.id}/cancel`)
    expect((await a.put('/api/products/1/reviews').send(review)).body.review.verified).toBe(false)
    expect((await a.put('/api/products/1/reviews').send({ ...review, verified: true })).status).toBe(400)
  })
})

describe('promo codes', () => {
  const soon = new Date('2999-01-01')
  const makeCodes = () => Coupon.insertMany([
    { code: 'WELCOME10', percent: 10, maxOff: 500, minOrder: 999, expires: soon },
    { code: 'OLD5', percent: 5, maxOff: 100, minOrder: 0, expires: new Date('2020-01-01') },
  ])
  const check = (a, code) => a.post('/api/coupons/check').send({ code })
  const order = (a, code) => a.post('/api/orders').send({ payment: 'cod', address, couponCode: code })

  it('lists only codes that have not ended, without who used them', async () => {
    await makeCodes()
    const res = await request(app).get('/api/coupons')
    expect(res.body.coupons.map((c) => c.code)).toEqual(['WELCOME10'])
    expect(res.body.coupons[0].usedBy).toBeUndefined()
  })

  it('previews the discount on the cart total after product coupons, ignoring case and spaces', async () => {
    await makeCodes()
    const a = await signedIn()
    await add(a, [4, 1]) // 1499, no product coupon
    expect((await check(a, ' welcome10 ')).body).toMatchObject({ code: 'WELCOME10', percent: 10, off: 149, total: 1499, payable: 1350 })
  })

  it('caps the discount at the code limit', async () => {
    await makeCodes()
    const a = await signedIn()
    await add(a, [1, 1]) // 56905 after its own 5% coupon; 10% would be 5690
    expect((await check(a, 'WELCOME10')).body.off).toBe(500)
  })

  it.each([['an unknown code', 'NOPE', 'This code is not valid.'], ['a badly formed code', 'a b!', 'This code is not valid.'], ['an expired code', 'OLD5', 'This code has expired.']])('refuses %s', async (_n, code, message) => {
    await makeCodes()
    const a = await signedIn()
    await add(a, [4, 1])
    const res = await check(a, code)
    expect(res.status).toBe(400)
    expect(res.body.error.message).toBe(message)
  })

  it('asks for more when the cart is under the minimum', async () => {
    await makeCodes()
    const a = await signedIn()
    await add(a, [3, 1]) // 1699 after coupon is above 999, so use a cheaper cart
    await Product.updateOne({ id: 3 }, { price: 500, coupon: 0 })
    const res = await check(a, 'WELCOME10')
    expect(res.body.error.message).toBe('Add items worth ₹499 more to use this code.')
  })

  it('charges the code on the order, saves it, and lets each shopper use it once', async () => {
    await makeCodes()
    const a = await signedIn()
    await add(a, [4, 1])
    const res = await order(a, 'welcome10')
    expect(res.status).toBe(201)
    expect(res.body.order).toMatchObject({ couponCode: 'WELCOME10', codeOff: 149 })
    await add(a, [4, 1])
    const again = await order(a, 'WELCOME10')
    expect(again.status).toBe(400)
    expect(again.body.error.code).toBe('COUPON_USED')
    expect((await a.get('/api/cart')).body.cart).toEqual([{ productId: 4, qty: 1 }]) // refused order keeps the cart
    const b = await signedIn('ben@example.com', 'Ben Rao')
    await add(b, [4, 1])
    expect((await order(b, 'WELCOME10')).status).toBe(201)
  })

  it('only one of two simultaneous orders gets the code', async () => {
    await makeCodes()
    const a = await signedIn()
    await add(a, [4, 1])
    const [x, y] = await Promise.all([order(a, 'WELCOME10'), order(a, 'WELCOME10')])
    expect([x.status, y.status].filter((c) => c === 201)).toHaveLength(1)
    expect((await Coupon.findOne({ code: 'WELCOME10' })).usedBy).toHaveLength(1)
  })

  it('refuses an order with a bad code and changes nothing', async () => {
    await makeCodes()
    const a = await signedIn()
    const before = await stockOf(4)
    await add(a, [4, 1])
    expect((await order(a, 'NOPE')).status).toBe(400)
    expect(await stockOf(4)).toBe(before)
    expect((await a.get('/api/cart')).body.cart).toEqual([{ productId: 4, qty: 1 }])
  })

  it('leaves the code free when an order is refused for stock, and frees it again when the order is cancelled', async () => {
    await makeCodes()
    const a = await signedIn()
    await add(a, [4, 1], [2, 1])
    await Product.updateOne({ id: 2 }, { stock: 0 }) // stock check fails
    expect((await order(a, 'WELCOME10')).status).toBe(409)
    expect((await Coupon.findOne({ code: 'WELCOME10' })).usedBy).toHaveLength(0)
    await Product.updateOne({ id: 2 }, { stock: 5 })
    const placed = (await order(a, 'WELCOME10')).body.order
    expect((await Coupon.findOne({ code: 'WELCOME10' })).usedBy).toHaveLength(1)
    await a.post(`/api/orders/${placed.id}/cancel`)
    expect((await Coupon.findOne({ code: 'WELCOME10' })).usedBy).toHaveLength(0)
  })
})

describe('Amazon Pay wallet', () => {
  const topUp = (a, amount) => a.post('/api/wallet/topup').send({ amount })
  const orderWith = (a, payment = 'wallet', couponCode) => a.post('/api/orders').send({ payment, address, couponCode })

  it('starts empty, tops up, and lists the statement newest first', async () => {
    const a = await signedIn()
    expect((await a.get('/api/wallet')).body).toEqual({ balance: 0, transactions: [] })
    expect((await topUp(a, 500)).status).toBe(201)
    const { body } = await topUp(a, 250)
    expect(body.balance).toBe(750)
    expect(body.transactions.map((t) => [t.kind, t.reason, t.amount, t.balanceAfter])).toEqual([['credit', 'topup', 250, 750], ['credit', 'topup', 500, 500]])
  })

  it.each([[0], [-5], [1.5], ['100'], [10001], [null]])('refuses a top-up of %s', async (amount) => {
    const a = await signedIn()
    const res = await topUp(a, amount)
    expect(res.status).toBe(400)
    expect((await a.get('/api/wallet')).body.balance).toBe(0)
  })

  it('stops a top-up that would take the balance over ₹50,000, even when sent at the same moment', async () => {
    const a = await signedIn()
    for (let i = 0; i < 4; i++) await topUp(a, 10000)
    const results = await Promise.all([topUp(a, 10000), topUp(a, 10000)])
    expect(results.map((r) => r.status).sort()).toEqual([201, 400])
    expect((await a.get('/api/wallet')).body.balance).toBe(50000)
    const full = await topUp(a, 1)
    expect(full.body.error.code).toBe('WALLET_FULL')
  })

  it('pays an order from the balance and records the debit against the order', async () => {
    const a = await signedIn()
    await topUp(a, 5000)
    await add(a, [4, 1]) // 1499
    const res = await orderWith(a)
    expect(res.status).toBe(201)
    const wallet = (await a.get('/api/wallet')).body
    expect(wallet.balance).toBe(3501)
    expect(wallet.transactions[0]).toMatchObject({ kind: 'debit', reason: 'order', amount: 1499, balanceAfter: 3501, orderId: res.body.order.id })
  })

  it('takes the promo code off before debiting', async () => {
    await Coupon.create({ code: 'WELCOME10', percent: 10, maxOff: 500, minOrder: 999, expires: new Date('2999-01-01') })
    const a = await signedIn()
    await topUp(a, 5000)
    await add(a, [4, 1])
    await orderWith(a, 'wallet', 'WELCOME10')
    expect((await a.get('/api/wallet')).body.balance).toBe(5000 - 1350)
  })

  it('refuses a wallet order the balance cannot cover and changes nothing', async () => {
    const a = await signedIn()
    await topUp(a, 1000)
    const before = await stockOf(4)
    await add(a, [4, 1])
    const res = await orderWith(a)
    expect(res.status).toBe(400)
    expect(res.body.error.code).toBe('INSUFFICIENT_BALANCE')
    expect((await a.get('/api/wallet')).body.balance).toBe(1000)
    expect(await stockOf(4)).toBe(before)
    expect((await a.get('/api/cart')).body.cart).toEqual([{ productId: 4, qty: 1 }])
    expect((await orderWith(a, 'cod')).status).toBe(201) // other methods still work
  })

  it('does not touch the wallet for other payment methods', async () => {
    const a = await signedIn()
    await topUp(a, 3000)
    await add(a, [4, 1])
    await orderWith(a, 'upi')
    expect((await a.get('/api/wallet')).body.balance).toBe(3000)
  })

  it('refunds a cancelled wallet order once, at what was paid', async () => {
    await Coupon.create({ code: 'WELCOME10', percent: 10, maxOff: 500, minOrder: 999, expires: new Date('2999-01-01') })
    const a = await signedIn()
    await topUp(a, 5000)
    await add(a, [4, 1])
    const placed = (await orderWith(a, 'wallet', 'WELCOME10')).body.order
    await Promise.all([a.post(`/api/orders/${placed.id}/cancel`), a.post(`/api/orders/${placed.id}/cancel`)])
    const wallet = (await a.get('/api/wallet')).body
    expect(wallet.balance).toBe(5000)
    expect(wallet.transactions.filter((t) => t.reason === 'refund')).toEqual([expect.objectContaining({ kind: 'credit', amount: 1350, orderId: placed.id })])
  })

  it('does not refund the wallet when a cash order is cancelled', async () => {
    const a = await signedIn()
    await add(a, [4, 1])
    const placed = (await orderWith(a, 'cod')).body.order
    await a.post(`/api/orders/${placed.id}/cancel`)
    expect((await a.get('/api/wallet')).body).toEqual({ balance: 0, transactions: [] })
  })

  it('keeps each shopper\'s wallet separate', async () => {
    const a = await signedIn()
    const b = await signedIn('ben@example.com', 'Ben Rao')
    await topUp(a, 700)
    expect((await b.get('/api/wallet')).body.balance).toBe(0)
  })
})
