import { describe, expect, it } from 'vitest'
import { initialState, sanitize } from './sanitize'

const goodOrder = { id: 'OD1', email: 'A@B.co', date: '2026-12-10T10:00:00Z', payment: 'upi', items: [{ id: 1, qty: 2, price: 500 }], address: { fullName: 'Asha', city: 'Noida' } }

describe('sanitize (data read back from the browser)', () => {
  it('turns nothing, wrong types and garbage into an empty state', () => {
    for (const bad of [undefined, null, 5, 'text', [], { cart: 'x', orders: 7, users: {} }]) {
      expect(sanitize(bad)).toEqual(initialState)
    }
  })

  it('drops cart lines for unknown products, bad quantities and duplicates', () => {
    const s = sanitize({ cart: [{ id: 1, qty: 2 }, { id: 1, qty: 5 }, { id: 999, qty: 1 }, { id: 2, qty: 0 }, { id: 3, qty: 'many' }, null] })
    expect(s.cart).toEqual([{ id: 1, qty: 2 }])
  })

  it('caps a tampered quantity at 10 and at the stock', () => {
    expect(sanitize({ cart: [{ id: 1, qty: 9999 }] }).cart[0].qty).toBe(10)
    expect(sanitize({ cart: [{ id: 13, qty: 9 }] }).cart[0].qty).toBe(1)
  })

  it('keeps only valid, unique wish list ids', () => {
    expect(sanitize({ wishlist: [1, 1, 2, 999, 'x'] }).wishlist).toEqual([1, 2])
  })

  it('cleans users and only keeps a session that matches a user', () => {
    const s = sanitize({ users: [{ name: ' Asha ', email: 'ASHA@Example.com' }, { name: 'Dup', email: 'asha@example.com' }, { name: '', email: 'x@y.co' }, { name: 'No', email: 'bad' }], session: 'asha@example.com' })
    expect(s.users).toEqual([{ name: 'Asha', email: 'asha@example.com' }])
    expect(s.session).toBe('asha@example.com')
    expect(sanitize({ users: [], session: 'ghost@example.com' }).session).toBeNull()
  })

  it('keeps a valid order, normalises it, and fills missing address fields', () => {
    const [o] = sanitize({ orders: [goodOrder] }).orders
    expect(o.email).toBe('a@b.co')
    expect(o.date).toBe('2026-12-10T10:00:00.000Z')
    expect(o.address).toEqual({ fullName: 'Asha', phone: '', pincode: '', line1: '', city: 'Noida', state: '' })
  })

  it('drops broken orders and broken items inside orders', () => {
    const s = sanitize({ orders: [{ ...goodOrder, date: 'not a date' }, { ...goodOrder, items: [] }, { ...goodOrder, items: [{ id: 999, qty: 1, price: 1 }] }, { ...goodOrder, items: [{ id: 1, qty: 1, price: -5 }] }, { ...goodOrder, id: '' }, { ...goodOrder, items: [{ id: 1, qty: 1, price: 10 }, { id: 2, qty: 0, price: 10 }] }] })
    expect(s.orders).toHaveLength(1)
    expect(s.orders[0].items).toEqual([{ id: 1, qty: 1, price: 10 }])
  })

  it('falls back to cash on delivery for an unknown payment method', () => {
    expect(sanitize({ orders: [{ ...goodOrder, payment: 'bitcoin' }] }).orders[0].payment).toBe('cod')
  })

  it('limits very long text and long lists', () => {
    const long = 'x'.repeat(5000)
    expect(sanitize({ orders: [{ ...goodOrder, address: { line1: long } }] }).orders[0].address.line1).toHaveLength(150)
    expect(sanitize({ wishlist: Array(500).fill(1) }).wishlist).toEqual([1])
    expect(sanitize({ orders: Array(200).fill(goodOrder) }).orders).toHaveLength(50)
  })
})

describe('sanitize reviews', () => {
  const ok = { productId: 1, email: 'a@b.co', name: 'A', stars: 5, headline: 'Good', body: 'Nice one', date: '2026-01-01T00:00:00.000Z' }
  it('keeps valid reviews and drops bad stars, unknown products and duplicates', () => {
    const out = sanitize({ reviews: [ok, { ...ok, stars: 9 }, { ...ok, productId: 999 }, { ...ok, headline: 'Dup' }, { ...ok, body: '' }] })
    expect(out.reviews).toEqual([ok])
  })
})
