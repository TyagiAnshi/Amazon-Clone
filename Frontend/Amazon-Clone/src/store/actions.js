import { api, ApiError } from '../api/client'

const asCart = ({ cart }) => ({ cart: cart.map(({ productId, qty }) => ({ id: productId, qty })) })
const EMPTY = { user: null, cart: [], wishlist: [], orders: [], addresses: [], pincode: '' }

async function loadAccount() {
  const [cart, wish, orders, saved] = await Promise.all([api('/cart'), api('/wishlist'), api('/orders'), api('/addresses')])
  return { ...asCart(cart), wishlist: wish.wishlist, orders: orders.orders, addresses: saved.addresses }
}

// `set(patch)` merges into the store. The server is the source of truth: every change waits for its answer and
// then replaces the local copy with what the server says.
export function createActions(set) {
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
  const startSession = async (path, body) => {
    const { user } = await api(path, { method: 'POST', body })
    set({ problem: null, user, ...(await loadAccount()) })
  }

  return {
    async boot(isLive) {
      try {
        const { user } = await api('/auth/me')
        const account = await loadAccount()
        if (isLive()) set({ user, ...account })
      } catch (err) {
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
      return placed
    },
    // throws, so the form can show the server's messages next to the fields
    async addAddress(address) {
      const { addresses } = await api('/addresses', { method: 'POST', body: address })
      set({ problem: null, addresses })
    },
    saveReview: (productId, review) => api(`/products/${productId}/reviews`, { method: 'PUT', body: review }).then((r) => r.review),
    // for buttons
    signOut: () => run(async () => {
      await api('/auth/logout', { method: 'POST' })
      return EMPTY
    }),
    refresh: () => run(async () => ({ ...asCart(await api('/cart')) })),
    add: (items) => run(async () => asCart(await api('/cart/items', { method: 'POST', body: { items } }))),
    setQty: (id, qty) => run(async () => asCart(qty < 1 ? await api(`/cart/items/${id}`, { method: 'DELETE' }) : await api(`/cart/items/${id}`, { method: 'PUT', body: { qty } }))),
    remove: (id) => run(async () => asCart(await api(`/cart/items/${id}`, { method: 'DELETE' }))),
    cancelOrder: (id) => run(async () => {
      const { order } = await api(`/orders/${id}/cancel`, { method: 'POST' })
      return (s) => ({ orders: s.orders.map((o) => (o.id === id ? order : o)) })
    }),
    // choosing a saved address also drops a pincode typed into the location window
    chooseAddress: (id) => run(async () => ({ ...(await api(`/addresses/${id}/default`, { method: 'PUT' })), pincode: '' })),
    removeAddress: (id) => run(() => api(`/addresses/${id}`, { method: 'DELETE' })),
    setPincode: (pincode) => set({ pincode }),
    wish: (id, on) => run(() => api(`/wishlist/${id}`, { method: on ? 'PUT' : 'DELETE' })),
  }
}
