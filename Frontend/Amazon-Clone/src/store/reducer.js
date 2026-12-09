import { getProduct } from '../data/products'
import { maxQty } from '../utils/pricing'
import { initialState } from './sanitize'

export { initialState }

export const actions = {
  add: (id, qty = 1) => ({ type: 'cart/add', id, qty }),
  addMany: (ids) => ({ type: 'cart/addMany', ids }),
  setQty: (id, qty) => ({ type: 'cart/setQty', id, qty }),
  remove: (id) => ({ type: 'cart/remove', id }),
  toggleWish: (id) => ({ type: 'wish/toggle', id }),
  register: (name, email) => ({ type: 'user/register', name, email }),
  signIn: (email) => ({ type: 'user/signIn', email }),
  signOut: () => ({ type: 'user/signOut' }),
  placeOrder: (order) => ({ type: 'order/place', order }),
  saveReview: (review) => ({ type: 'review/save', review }),
  replace: (state) => ({ type: 'replace', state }),
}

function addToCart(cart, id, qty) {
  const product = getProduct(id)
  if (!product || !Number.isInteger(qty) || qty < 1 || maxQty(product) < 1) return cart
  const line = cart.find((l) => l.id === id)
  const next = Math.min(maxQty(product), (line?.qty ?? 0) + qty)
  return line ? cart.map((l) => (l.id === id ? { ...l, qty: next } : l)) : [...cart, { id, qty: next }]
}

// Pure: no clock, no randomness. Ids and dates arrive inside the action.
export function reducer(state, action) {
  switch (action.type) {
    case 'cart/add':
      return { ...state, cart: addToCart(state.cart, action.id, action.qty) }
    case 'cart/addMany':
      return { ...state, cart: action.ids.reduce((cart, id) => addToCart(cart, id, 1), state.cart) }
    case 'cart/setQty': {
      const product = getProduct(action.id)
      if (!product || !state.cart.some((l) => l.id === action.id) || !Number.isInteger(action.qty)) return state
      if (action.qty < 1) return { ...state, cart: state.cart.filter((l) => l.id !== action.id) }
      const qty = Math.min(action.qty, maxQty(product))
      return { ...state, cart: state.cart.map((l) => (l.id === action.id ? { ...l, qty } : l)) }
    }
    case 'cart/remove':
      return { ...state, cart: state.cart.filter((l) => l.id !== action.id) }
    case 'wish/toggle': {
      if (!getProduct(action.id)) return state
      const on = state.wishlist.includes(action.id)
      return { ...state, wishlist: on ? state.wishlist.filter((id) => id !== action.id) : [...state.wishlist, action.id] }
    }
    case 'user/register':
      if (state.users.some((u) => u.email === action.email)) return state
      return { ...state, users: [...state.users, { name: action.name, email: action.email }], session: action.email }
    case 'user/signIn':
      return state.users.some((u) => u.email === action.email) ? { ...state, session: action.email } : state
    case 'user/signOut':
      return { ...state, session: null }
    case 'order/place':
      return { ...state, orders: [action.order, ...state.orders], cart: [] }
    case 'review/save': {
      const r = action.review
      if (!state.users.some((u) => u.email === r.email) || state.session !== r.email) return state
      const others = state.reviews.filter((v) => !(v.productId === r.productId && v.email === r.email))
      return { ...state, reviews: [r, ...others].slice(0, 200) }
    }
    case 'replace':
      return action.state
    default:
      return state
  }
}
