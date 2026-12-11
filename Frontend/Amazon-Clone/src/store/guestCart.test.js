import { beforeEach, describe, expect, it } from 'vitest'
import { addToGuestCart, cleanCart, MAX_LINES, readGuestCart, setGuestQty, writeGuestCart } from './guestCart'

const shop = [{ id: 1, stock: 50 }, { id: 2, stock: 3 }, { id: 3, stock: 0 }]

beforeEach(() => localStorage.clear())

describe('cleanCart', () => {
  it('keeps clean lines and drops bad quantities, repeats, non-numbers and non-lists', () => {
    expect(cleanCart([{ id: 1, qty: 2 }, { id: 1, qty: 5 }, { id: 2, qty: 0 }, { id: 3, qty: 11 }, { id: '4', qty: 1 }, null])).toEqual([{ id: 1, qty: 2 }])
    expect(cleanCart('nope')).toEqual([])
  })
  it('stops at the most lines allowed', () => {
    const many = Array.from({ length: MAX_LINES + 5 }, (_, i) => ({ id: i + 1, qty: 1 }))
    expect(cleanCart(many)).toHaveLength(MAX_LINES)
  })
})

describe('storage', () => {
  it('saves, reads back and removes an emptied cart', () => {
    writeGuestCart([{ id: 1, qty: 2 }])
    expect(readGuestCart()).toEqual([{ id: 1, qty: 2 }])
    writeGuestCart([])
    expect(localStorage.getItem('guestCart')).toBeNull()
  })
  it('starts empty when the stored text is not JSON', () => {
    localStorage.setItem('guestCart', '{oops')
    expect(readGuestCart()).toEqual([])
  })
})

describe('addToGuestCart', () => {
  it('adds, merges repeats, and caps at 10 or the stock', () => {
    expect(addToGuestCart([], [{ productId: 1, qty: 4 }], shop)).toEqual([{ id: 1, qty: 4 }])
    expect(addToGuestCart([{ id: 1, qty: 8 }], [{ productId: 1, qty: 5 }], shop)).toEqual([{ id: 1, qty: 10 }])
    expect(addToGuestCart([], [{ productId: 2, qty: 9 }], shop)).toEqual([{ id: 2, qty: 3 }])
  })
  it('skips sold-out and unknown products without changing the cart it was given', () => {
    const cart = [{ id: 1, qty: 1 }]
    expect(addToGuestCart(cart, [{ productId: 3, qty: 1 }, { productId: 99, qty: 1 }], shop)).toEqual([{ id: 1, qty: 1 }])
    expect(cart).toEqual([{ id: 1, qty: 1 }])
  })
  it('refuses a cart with too many different products', () => {
    const big = Array.from({ length: MAX_LINES + 1 }, (_, i) => ({ id: i + 100, stock: 5 }))
    const full = big.slice(0, MAX_LINES).map((p) => ({ id: p.id, qty: 1 }))
    expect(addToGuestCart(full, [{ productId: big[MAX_LINES].id, qty: 1 }], big)).toBeNull()
  })
})

describe('setGuestQty', () => {
  it('changes, caps and removes lines', () => {
    const cart = [{ id: 1, qty: 1 }, { id: 2, qty: 1 }]
    expect(setGuestQty(cart, 2, 9, shop)).toEqual([{ id: 1, qty: 1 }, { id: 2, qty: 3 }])
    expect(setGuestQty(cart, 1, 0, shop)).toEqual([{ id: 2, qty: 1 }])
    expect(setGuestQty(cart, 99, 2, shop)).toEqual(cart)
  })
})
