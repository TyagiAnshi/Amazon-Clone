import { api, ApiError } from '../api/client'
import { addToGuestCart, readGuestCart, setGuestQty, writeGuestCart } from './guestCart'

// The server's catalogue (live prices, stock and coupons) replaces the bundled copy. If it cannot be loaded or looks
// wrong, the bundled copy stays, so browsing keeps working even while the API is asleep or down (DEC-051).
const isCatalogue = (list) => Array.isArray(list) && list.length > 0 && list.every((p) => Number.isInteger(p?.id) && typeof p.title === 'string' && Number.isFinite(p.price) && Number.isFinite(p.stock) && typeof p.image === 'string')
async function fetchCatalogue() {
  try {
    const { products } = await api('/products')
    return isCatalogue(products) ? { products, catalogue: 'server' } : {}
  } catch (err) {
    console.warn('Using the bundled catalogue:', err.message)
    return {}
  }
}

const asCart = ({ cart }) => ({ cart: cart.map(({ productId, qty }) => ({ id: productId, qty })) })
const EMPTY = { user: null, cart: [], wishlist: [], orders: [], addresses: [], wallet: { balance: 0, transactions: [] }, pincode: '' }

async function loadAccount() {
  const [cart, wish, orders, saved, wallet] = await Promise.all([api('/cart'), api('/wishlist'), api('/orders'), api('/addresses'), api('/wallet')])
  return { ...asCart(cart), wishlist: wish.wishlist, orders: orders.orders, addresses: saved.addresses, wallet }
}

// `set(patch)` merges into the store. The server is the source of truth: every change waits for its answer and
// then replaces the local copy with what the server says.
export function createActions(set) {
  let current = null // the latest state, handed over by sync(); lets actions ask "is anyone signed in?"
  const get = () => current
  let sessionKnown
  const known = new Promise((resolve) => { sessionKnown = resolve }) // settles once the first sign-in check is done, so an early click is not mistaken for a guest's
  const fail = (err) => {
    if (err instanceof ApiError && err.status === 401) return set({ ...EMPTY, problem: 'Your session has expired. Please sign in again.' })
    if (!(err instanceof ApiError)) console.error('Unexpected error:', err)
    set({ problem: err instanceof ApiError ? err.message : 'Something went wrong. Please try again.' })
  }

  // For buttons: shows a problem banner on failure and returns whether it worked
  const run = async (fn) => {
    try {
      const patch = await fn()
      set((s) => ({ problem: null, ...(typeof patch === 'function' ? patch(s) : patch) })) // a function sees the latest state
      return true
    } catch (err) {
      fail(err)
      return false
    }
  }
  // Cart changes for a visitor stay in the browser (guestCart.js); for a signed-in user the server holds the cart
  const guest = (change) => {
    const { cart, products } = get()
    const next = change(cart, products)
    if (!next) {
      set({ problem: 'Your cart is full.' })
      return false
    }
    writeGuestCart(next)
    set({ problem: null, cart: next })
    return true
  }
  // After signing in, the visitor's cart is added to the account (the server applies its own limits), then cleared.
  // If that fails the account is still signed in and the browser copy is kept, so nothing is lost. Returns a message or null.
  // the balance is the server's; if this fails the old figure stays until the next reload
  const refreshWallet = () => api('/wallet').then((wallet) => set({ wallet })).catch((err) => console.warn('Wallet not refreshed:', err.message))
  async function mergeGuestCart() {
    const { products } = get()
    const items = readGuestCart().filter((l) => products.some((p) => p.id === l.id)).map((l) => ({ productId: l.id, qty: l.qty }))
    if (!items.length) {
      writeGuestCart([])
      return null
    }
    try {
      await api('/cart/items', { method: 'POST', body: { items } })
      writeGuestCart([])
      return null
    } catch (err) {
      console.warn('Could not add the guest cart to the account:', err.message)
      return 'We could not add the items from your earlier cart. They are still saved in this browser.'
    }
  }
  const startSession = async (path, body) => {
    const { user } = await api(path, { method: 'POST', body })
    const problem = await mergeGuestCart()
    set({ problem, user, ...(await loadAccount()) })
  }

  return {
    sync: (state) => {
      current = state
      if (state.ready) sessionKnown()
    },
    async boot(isLive) {
      fetchCatalogue().then((catalogue) => isLive() && set(catalogue)) // does not hold the page back
      try {
        const { user } = await api('/auth/me')
        const account = await loadAccount()
        if (isLive()) set({ user, ...account })
      } catch (err) {
        if (isLive()) set({ cart: readGuestCart() }) // nobody is signed in (or the API is unreachable): show the browser's cart
        if (isLive() && !(err instanceof ApiError && err.status === 401)) fail(err) // 401 only means "not signed in"
      } finally {
        if (isLive()) set({ ready: true })
      }
    },
    // for forms: these throw, so the form can show the message next to the field
    signIn: (email, password) => startSession('/auth/login', { email, password }),
    register: (name, email, password) => startSession('/auth/register', { name, email, password }),
    async placeOrder(order) {
      const { order: placed } = await api('/orders', { method: 'POST', body: order })
      set((s) => ({ problem: null, cart: [], orders: [placed, ...s.orders] }))
      fetchCatalogue().then(set) // stock changed
      if (placed.payment === 'wallet') refreshWallet()
      return placed
    },
    // throws, so the form can show the server's messages next to the fields
    async addAddress(address) {
      const { addresses } = await api('/addresses', { method: 'POST', body: address })
      set({ problem: null, addresses })
    },
    // throws, so the form can show the server's message
    async topUp(amount) {
      const wallet = await api('/wallet/topup', { method: 'POST', body: { amount } })
      set({ problem: null, wallet })
    },
    // what a promo code would take off the cart now; throws the server's reason if it cannot be used
    checkCode: (code) => api('/coupons/check', { method: 'POST', body: { code } }),
    saveReview: (productId, review) => api(`/products/${productId}/reviews`, { method: 'PUT', body: review }).then((r) => r.review),
    // for buttons
    signOut: () => run(async () => {
      await api('/auth/logout', { method: 'POST' })
      return EMPTY
    }),
    refresh: () => run(async () => ({ ...asCart(await api('/cart')) })),
    add: async (items) => {
      await known
      return get().user ? run(async () => asCart(await api('/cart/items', { method: 'POST', body: { items } }))) : guest((cart, ps) => addToGuestCart(cart, items, ps))
    },
    setQty: async (id, qty) => {
      await known
      return get().user ? run(async () => asCart(qty < 1 ? await api(`/cart/items/${id}`, { method: 'DELETE' }) : await api(`/cart/items/${id}`, { method: 'PUT', body: { qty } }))) : guest((cart, ps) => setGuestQty(cart, id, qty, ps))
    },
    remove: async (id) => {
      await known
      return get().user ? run(async () => asCart(await api(`/cart/items/${id}`, { method: 'DELETE' }))) : guest((cart, ps) => setGuestQty(cart, id, 0, ps))
    },
    cancelOrder: (id) => run(async () => {
      const { order } = await api(`/orders/${id}/cancel`, { method: 'POST' })
      fetchCatalogue().then(set) // stock came back
      if (order.payment === 'wallet') refreshWallet() // the refund
      return (s) => ({ orders: s.orders.map((o) => (o.id === id ? order : o)) })
    }),
    // choosing a saved address also drops a pincode typed into the location window
    chooseAddress: (id) => run(async () => ({ ...(await api(`/addresses/${id}/default`, { method: 'PUT' })), pincode: '' })),
    removeAddress: (id) => run(() => api(`/addresses/${id}`, { method: 'DELETE' })),
    setPincode: (pincode) => set({ pincode }),
    wish: (id, on) => run(() => api(`/wishlist/${id}`, { method: on ? 'PUT' : 'DELETE' })),
  }
}
