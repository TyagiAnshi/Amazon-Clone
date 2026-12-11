import { vi } from 'vitest'
import { couponPercent, couponPrice } from '../data/coupons'
import { usedCoupons } from '../store/selectors'
import { getProduct } from '../data/products'
import { maxQty } from '../utils/pricing'

// A small in-memory stand-in for the backend, following the same contract (see Backend/README.md).
// The real rules are tested in Backend/src/*.test.js; this only lets the page tests run without a server.
const ok = (body, status = 200) => [status, body]
const err = (status, code, message, fields) => [status, { error: { code, message, fields } }]

export function installFakeApi({ user = null, cart = [], wishlist = [], orders = [], reviews = [], addresses = [] } = {}) {
  const world = { users: [], session: null, carts: {}, wishes: {}, orders: {}, saved: {}, chosen: {}, reviews, offline: false, failures: [], calls: [] }
  const add = (u) => {
    world.users.push({ id: `id-${u.email}`, password: 'longenough1', ...u })
    world.carts[u.email] = cart.map((l) => ({ ...l }))
    world.wishes[u.email] = [...wishlist]
    world.orders[u.email] = orders.map((o) => ({ ...o })) // copies, so one test cancelling an order cannot change another test's data
    world.saved[u.email] = addresses.map((a, i) => ({ id: `ad${i + 1}`, ...a }))
  }
  if (user) {
    add(user)
    world.session = user.email
  }
  const me = () => world.users.find((u) => u.email === world.session)
  const publicUser = (u) => ({ id: u.id, name: u.name, email: u.email })

  function handle(method, path, body) {
    const failure = world.failures.findIndex((f) => f.method === method && f.path.test(path))
    if (failure >= 0) return world.failures.splice(failure, 1)[0].response
    if (method === 'POST' && path === '/auth/register') {
      const email = body.email.toLowerCase()
      if (world.users.some((u) => u.email === email)) return err(409, 'EMAIL_TAKEN', 'An account with this email already exists.')
      add({ name: body.name, email, password: body.password })
      world.session = email
      return ok({ user: publicUser(me()) }, 201)
    }
    if (method === 'POST' && path === '/auth/login') {
      const found = world.users.find((u) => u.email === body.email.toLowerCase() && u.password === body.password)
      if (!found) return err(401, 'BAD_CREDENTIALS', 'Incorrect email or password.')
      world.session = found.email
      return ok({ user: publicUser(found) })
    }
    if (method === 'POST' && path === '/auth/logout') {
      world.session = null
      return [204, null]
    }
    if (method === 'GET' && path === '/auth/me') return me() ? ok({ user: publicUser(me()) }) : err(401, 'UNAUTHENTICATED', 'Please sign in.')

    const reviewMatch = path.match(/^\/products\/(\d+)\/reviews$/)
    if (reviewMatch) {
      const productId = Number(reviewMatch[1])
      if (method === 'GET') return ok({ reviews: world.reviews.filter((r) => r.productId === productId) })
      if (!me()) return err(401, 'UNAUTHENTICATED', 'Please sign in.')
      const verified = world.orders[me().email].some((o) => o.status !== 'cancelled' && o.items.some((i) => i.id === productId))
      const review = { productId, name: me().name, ...body, verified, date: '2026-12-10T10:00:00.000Z' }
      world.reviews = [review, ...world.reviews.filter((r) => !(r.productId === productId && r.name === me().name))]
      return ok({ review })
    }

    if (!me()) return err(401, 'UNAUTHENTICATED', 'Please sign in.')
    const email = me().email
    const lines = world.carts[email]
    const asCart = () => ok({ cart: lines.map((l) => ({ ...l })) })
    if (method === 'GET' && path === '/cart') return asCart()
    if (method === 'POST' && path === '/cart/items') {
      for (const { productId, qty } of body.items) {
        const product = getProduct(productId)
        if (!product) return err(404, 'NOT_FOUND', 'Product not found.')
        const line = lines.find((l) => l.productId === productId)
        if (line) line.qty = Math.min(maxQty(product), line.qty + qty)
        else if (maxQty(product) > 0) lines.push({ productId, qty: Math.min(maxQty(product), qty) })
      }
      return asCart()
    }
    const item = path.match(/^\/cart\/items\/(\d+)$/)
    if (item && method === 'PUT') {
      const line = lines.find((l) => l.productId === Number(item[1]))
      if (!line) return err(404, 'NOT_IN_CART', 'That product is not in your cart.')
      line.qty = Math.min(body.qty, maxQty(getProduct(line.productId)))
      return asCart()
    }
    if (item && method === 'DELETE') {
      world.carts[email] = lines.filter((l) => l.productId !== Number(item[1]))
      return ok({ cart: world.carts[email] })
    }
    if (method === 'GET' && path === '/wishlist') return ok({ wishlist: world.wishes[email] })
    const wish = path.match(/^\/wishlist\/(\d+)$/)
    if (wish) {
      const id = Number(wish[1])
      world.wishes[email] = method === 'PUT' ? [...new Set([...world.wishes[email], id])] : world.wishes[email].filter((w) => w !== id)
      return ok({ wishlist: world.wishes[email] })
    }
    // same contract as the server: the chosen address is the default, else the first
    const book = () => {
      const list = world.saved[email]
      const def = list.find((a) => a.id === world.chosen[email]) ?? list[0]
      return ok({ addresses: list.map((a) => ({ ...a, isDefault: a === def })) })
    }
    if (method === 'GET' && path === '/addresses') return book()
    if (method === 'POST' && path === '/addresses') {
      if (world.saved[email].length >= 10) return err(400, 'ADDRESS_LIMIT', 'You can save up to 10 addresses.')
      world.saved[email].push({ id: `ad${world.saved[email].length + 1}-${world.calls.length}`, ...body })
      const [, json] = book()
      return ok(json, 201)
    }
    const saved = path.match(/^\/addresses\/([\w-]+)(\/default)?$/)
    if (saved && method === 'PUT') {
      if (!world.saved[email].some((a) => a.id === saved[1])) return err(404, 'NOT_FOUND', 'Address not found.')
      world.chosen[email] = saved[1]
      return book()
    }
    if (saved && method === 'DELETE') {
      world.saved[email] = world.saved[email].filter((a) => a.id !== saved[1])
      return book()
    }
    const cancel = path.match(/^\/orders\/(OD\w+)\/cancel$/)
    if (cancel && method === 'POST') {
      const order = world.orders[email].find((o) => o.id === cancel[1])
      if (!order) return err(404, 'NOT_FOUND', 'Order not found.')
      order.status = 'cancelled'
      return ok({ order })
    }
    if (method === 'GET' && path === '/orders') return ok({ orders: world.orders[email] })
    if (method === 'POST' && path === '/orders') {
      if (!lines.length) return err(400, 'CART_EMPTY', 'Your cart is empty.')
      const used = usedCoupons({ orders: world.orders[email] }) // same rule as the server: one use per product
      const order = {
        id: `OD${String(world.orders[email].length + 1).padStart(12, '0')}`,
        date: '2026-12-10T10:00:00.000Z',
        status: 'placed',
        payment: body.payment,
        address: body.address,
        items: lines.map((l) => ({ id: l.productId, title: getProduct(l.productId).title, qty: l.qty, price: couponPrice(getProduct(l.productId), used), couponPercent: couponPercent(getProduct(l.productId), used) })),
      }
      world.orders[email] = [order, ...world.orders[email]]
      world.carts[email] = []
      return ok({ order }, 201)
    }
    return err(404, 'NOT_FOUND', 'Route not found.')
  }

  vi.stubGlobal('fetch', async (url, { method = 'GET', body } = {}) => {
    if (world.offline) throw new TypeError('Failed to fetch')
    const path = String(url).replace(/^\/api/, '')
    world.calls.push(`${method} ${path}`)
    const [status, json] = handle(method, path, body ? JSON.parse(body) : undefined)
    return { ok: status < 400, status, json: async () => json }
  })

  return {
    world,
    // the next matching request gets this error instead of a normal answer
    failNext: (method, path, status, code, message, fields) => world.failures.push({ method, path, response: err(status, code, message, fields) }),
  }
}
