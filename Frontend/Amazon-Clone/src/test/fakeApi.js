import { vi } from 'vitest'
import { couponPercent, couponPrice } from '../data/coupons'
import { usedCoupons } from '../store/selectors'
import { getProduct, products as bundled } from '../data/products'
import { maxQty } from '../utils/pricing'

// A small in-memory stand-in for the backend, following the same contract (see Backend/README.md).
// The real rules are tested in Backend/src/*.test.js; this only lets the page tests run without a server.
const ok = (body, status = 200) => [status, body]
const err = (status, code, message, fields) => [status, { error: { code, message, fields } }]

export function installFakeApi({ user = null, cart = [], wishlist = [], orders = [], reviews = [], addresses = [], balance = 0, catalogue = bundled } = {}) {
  const world = { users: [], session: null, carts: {}, wishes: {}, orders: {}, saved: {}, chosen: {}, wallets: {}, catalogue, reviews, offline: false, failures: [], calls: [] }
  const add = (u) => {
    world.users.push({ id: `id-${u.email}`, password: 'longenough1', ...u })
    world.carts[u.email] = cart.map((l) => ({ ...l }))
    world.wishes[u.email] = [...wishlist]
    world.orders[u.email] = orders.map((o) => ({ ...o })) // copies, so one test cancelling an order cannot change another test's data
    world.wallets[u.email] = { balance, transactions: [] }
    world.saved[u.email] = addresses.map((a, i) => ({ id: `ad${i + 1}`, ...a }))
  }
  if (user) {
    add(user)
    world.session = user.email
  }
  // one sample code, same rules as the server's WELCOME10; the real rules are tested in the backend
  const CODE = { code: 'WELCOME10', percent: 10, maxOff: 500, minOrder: 999 }
  const codeOff = (total) => Math.min(Math.floor((total * CODE.percent) / 100), CODE.maxOff)
  const quote = () => {
    const used = usedCoupons({ orders: world.orders[me().email] })
    return world.carts[me().email].reduce((sum, l) => sum + couponPrice(getProduct(l.productId), used) * l.qty, 0)
  }
  const codeProblem = (code, total) => {
    if (String(code).trim().toUpperCase() !== CODE.code) return 'This code is not valid.'
    if (world.orders[me().email].some((o) => o.couponCode === CODE.code && o.status !== 'cancelled')) return 'You have already used this code.'
    return total < CODE.minOrder ? `Add items worth ₹${CODE.minOrder - total} more to use this code.` : null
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

    if (method === 'GET' && path === '/coupons') return ok({ coupons: [CODE] })
    if (method === 'GET' && path === '/products') return ok({ products: world.catalogue })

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
    if (method === 'POST' && path === '/coupons/check') {
      const total = quote()
      const bad = codeProblem(body.code, total)
      return bad ? err(400, 'INVALID_COUPON', bad) : ok({ code: CODE.code, percent: CODE.percent, off: codeOff(total), total, payable: total - codeOff(total) })
    }
    const wallet = world.wallets[email]
    const ledger = (kind, reason, amount, orderId = null) => {
      wallet.balance += kind === 'credit' ? amount : -amount
      wallet.transactions.unshift({ id: `t${wallet.transactions.length + 1}`, kind, reason, amount, balanceAfter: wallet.balance, orderId, date: '2026-12-12T10:00:00.000Z' })
    }
    if (method === 'GET' && path === '/wallet') return ok({ ...wallet })
    if (method === 'POST' && path === '/wallet/topup') {
      if (!Number.isInteger(body.amount) || body.amount < 1) return err(400, 'INVALID_INPUT', 'Some fields are invalid.', [{ field: 'amount', message: 'Enter an amount of at least ₹1.' }])
      if (body.amount > 10000) return err(400, 'INVALID_INPUT', 'Some fields are invalid.', [{ field: 'amount', message: 'You can add at most ₹10,000 at a time.' }])
      if (wallet.balance + body.amount > 50000) return err(400, 'WALLET_FULL', 'Your balance can hold at most ₹50,000.')
      ledger('credit', 'topup', body.amount)
      return ok({ ...wallet }, 201)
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
      if (order.payment === 'wallet' && order.paid) ledger('credit', 'refund', order.paid, order.id)
      return ok({ order })
    }
    if (method === 'GET' && path === '/orders') return ok({ orders: world.orders[email] })
    if (method === 'POST' && path === '/orders') {
      if (!lines.length) return err(400, 'CART_EMPTY', 'Your cart is empty.')
      const used = usedCoupons({ orders: world.orders[email] }) // same rule as the server: one use per product
      const bad = body.couponCode && codeProblem(body.couponCode, quote())
      if (bad) return err(400, 'INVALID_COUPON', bad)
      const payable = quote() - (body.couponCode ? codeOff(quote()) : 0)
      if (body.payment === 'wallet' && wallet.balance < payable) return err(400, 'INSUFFICIENT_BALANCE', 'Your Amazon Pay balance does not cover this order.')
      const order = {
        id: `OD${String(world.orders[email].length + 1).padStart(12, '0')}`,
        date: '2026-12-10T10:00:00.000Z',
        status: 'placed',
        payment: body.payment,
        address: body.address,
        couponCode: body.couponCode ? CODE.code : null,
        paid: payable,
        codeOff: body.couponCode ? codeOff(quote()) : 0,
        items: lines.map((l) => ({ id: l.productId, title: getProduct(l.productId).title, qty: l.qty, price: couponPrice(getProduct(l.productId), used), couponPercent: couponPercent(getProduct(l.productId), used) })),
      }
      world.orders[email] = [order, ...world.orders[email]]
      if (body.payment === 'wallet') ledger('debit', 'order', payable, order.id)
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
    addUser: add, // a registered shopper who is not signed in yet
    // the next matching request gets this error instead of a normal answer
    failNext: (method, path, status, code, message, fields) => world.failures.push({ method, path, response: err(status, code, message, fields) }),
  }
}
