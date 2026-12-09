import { describe, expect, it } from 'vitest'
import { products } from '../data/products'
import { actions, initialState, reducer } from './reducer'
import { cartCount, cartLines, currentUser, orderTotal, subtotal } from './selectors'

const run = (...acts) => acts.reduce(reducer, initialState)
const lowStock = products.find((p) => p.stock === 1) // MagSafe battery
const normal = products.find((p) => p.stock > 10)

describe('cart', () => {
  it('adds a product and merges repeat adds into one line', () => {
    const s = run(actions.add(normal.id, 2), actions.add(normal.id, 3))
    expect(s.cart).toEqual([{ id: normal.id, qty: 5 }])
    expect(cartCount(s)).toBe(5)
  })

  it('never goes above 10 per product', () => {
    expect(run(actions.add(normal.id, 8), actions.add(normal.id, 8)).cart[0].qty).toBe(10)
  })

  it('never goes above the stock', () => {
    expect(run(actions.add(lowStock.id, 5)).cart[0].qty).toBe(1)
  })

  it('ignores unknown products and bad quantities', () => {
    for (const bad of [actions.add(999, 1), actions.add(normal.id, 0), actions.add(normal.id, -2), actions.add(normal.id, 1.5), actions.add(normal.id, '3')]) {
      expect(run(bad)).toEqual(initialState)
    }
  })

  it('sets a quantity, clamps it, and removes the line at zero or below', () => {
    const base = [actions.add(normal.id, 2)]
    expect(run(...base, actions.setQty(normal.id, 4)).cart[0].qty).toBe(4)
    expect(run(...base, actions.setQty(normal.id, 99)).cart[0].qty).toBe(10)
    expect(run(...base, actions.setQty(normal.id, 0)).cart).toEqual([])
    expect(run(...base, actions.setQty(normal.id, -1)).cart).toEqual([])
  })

  it('does not create a line when setting the quantity of something not in the cart', () => {
    expect(run(actions.setQty(normal.id, 3)).cart).toEqual([])
  })

  it('adds many at once, one each', () => {
    const s = run(actions.addMany([1, 2, 3]), actions.addMany([1]))
    expect(s.cart).toEqual([{ id: 1, qty: 2 }, { id: 2, qty: 1 }, { id: 3, qty: 1 }])
  })

  it('removes a line', () => {
    expect(run(actions.add(1), actions.add(2), actions.remove(1)).cart).toEqual([{ id: 2, qty: 1 }])
  })

  it('computes the subtotal from catalogue prices', () => {
    const s = run(actions.add(1, 2), actions.add(15, 1))
    expect(subtotal(cartLines(s))).toBe(products[0].price * 2 + products[14].price)
  })
})

describe('wish list', () => {
  it('toggles a product on and off and ignores unknown ids', () => {
    expect(run(actions.toggleWish(3)).wishlist).toEqual([3])
    expect(run(actions.toggleWish(3), actions.toggleWish(3)).wishlist).toEqual([])
    expect(run(actions.toggleWish(999)).wishlist).toEqual([])
  })
})

describe('accounts', () => {
  it('registers and signs in; refuses a duplicate email', () => {
    const s = run(actions.register('Asha', 'asha@example.com'))
    expect(currentUser(s)).toEqual({ name: 'Asha', email: 'asha@example.com' })
    expect(run(actions.register('Asha', 'asha@example.com'), actions.register('Other', 'asha@example.com')).users).toHaveLength(1)
  })

  it('signs in only known emails, and signs out', () => {
    const s = run(actions.register('Asha', 'asha@example.com'), actions.signOut())
    expect(currentUser(s)).toBeNull()
    expect(currentUser(reducer(s, actions.signIn('nobody@example.com')))).toBeNull()
    expect(currentUser(reducer(s, actions.signIn('asha@example.com')))?.name).toBe('Asha')
  })
})

describe('orders', () => {
  it('places an order at the front of the list and empties the cart', () => {
    const order = { id: 'OD1', email: 'a@b.co', date: '2026-12-10T00:00:00.000Z', items: [{ id: 1, qty: 2, price: 100 }] }
    const s = run(actions.add(1, 2), actions.placeOrder(order))
    expect(s.cart).toEqual([])
    expect(s.orders[0]).toBe(order)
    expect(orderTotal(order)).toBe(200)
  })
})

it('returns the same state for an unknown action', () => {
  expect(reducer(initialState, { type: 'nope' })).toBe(initialState)
})

describe('review/save', () => {
  const user = { name: 'A', email: 'a@b.co' }
  const review = { productId: 1, email: user.email, name: 'A', stars: 5, headline: 'Good', body: 'Nice one', date: '2026-01-01T00:00:00.000Z' }
  it('saves for the signed-in user only, one per product', () => {
    const signed = run(actions.register(user.name, user.email))
    expect(reducer(initialState, actions.saveReview(review))).toBe(initialState)
    const twice = [review, { ...review, stars: 3 }].reduce((s, r) => reducer(s, actions.saveReview(r)), signed)
    expect(twice.reviews).toHaveLength(1)
    expect(twice.reviews[0].stars).toBe(3)
  })
})
