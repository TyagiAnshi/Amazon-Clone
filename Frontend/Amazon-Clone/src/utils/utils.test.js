import { describe, expect, it } from 'vitest'
import { getReviews, ratingBreakdown, ratingCount } from '../data/reviews'
import { couponLive, couponPercent, couponPrice, couponProducts } from '../data/coupons'
import { products } from '../data/products'
import { formatPrice } from './formatPrice'
import { discountPercent, maxQty } from './pricing'
import { filterProducts, NO_FILTER, sortProducts } from './productFilter'
import { EMAIL, validate, without } from './validate'

describe('validate', () => {
  const rules = { name: [(v) => v.length >= 2, 'short'], email: [(v) => EMAIL.test(v), 'bad email'], confirm: [(v, all) => v === all.password, 'mismatch'] }

  it('returns an error for each failing field only', () => {
    expect(validate(rules, { name: 'A', email: 'a@b.co', password: 'x', confirm: 'x' })).toEqual({ name: 'short' })
  })

  it('treats a missing field as an empty string', () => {
    expect(Object.keys(validate(rules, { password: '' }))).toEqual(['name', 'email'])
  })

  it('checks emails sensibly', () => {
    for (const ok of ['a@b.co', 'first.last@mail.example.org']) expect(EMAIL.test(ok)).toBe(true)
    for (const bad of ['', 'a', 'a@', '@b.co', 'a@b', 'a b@c.co', 'a@b .co']) expect(EMAIL.test(bad)).toBe(false)
  })
})

describe('without', () => {
  it('drops one key and leaves the original untouched', () => {
    const errors = { a: 1, b: 2 }
    expect(without(errors, 'a')).toEqual({ b: 2 })
    expect(errors).toEqual({ a: 1, b: 2 })
    expect(without(errors, 'zzz')).toEqual(errors)
  })
})

describe('formatPrice', () => {
  it('uses rupees and Indian digit grouping', () => {
    expect(formatPrice(174790)).toBe('₹1,74,790')
    expect(formatPrice(599)).toBe('₹599')
  })
  it('shows a dash for a non-number', () => {
    for (const bad of [NaN, undefined, null, Infinity, '12']) expect(formatPrice(bad)).toBe('—')
  })
})

describe('pricing', () => {
  it('limits quantity to 10 or the stock', () => {
    expect(maxQty({ stock: 99 })).toBe(10)
    expect(maxQty({ stock: 3 })).toBe(3)
    expect(maxQty({ stock: 0 })).toBe(0)
  })
  it('every product has a sensible discount', () => {
    for (const p of products) expect(discountPercent(p)).toBeGreaterThan(0)
  })
})

describe('sample reviews', () => {
  it('rating bars always add up to 100', () => {
    for (let r = 1; r <= 5; r += 0.1) expect(ratingBreakdown(r).reduce((a, b) => a + b, 0)).toBe(100)
  })
  it('every product gets 4 reviews with 1 to 5 stars and a stable rating count', () => {
    for (const p of products) {
      const reviews = getReviews(p)
      expect(reviews).toHaveLength(4)
      for (const r of reviews) expect(r.stars).toBeGreaterThanOrEqual(1) && expect(r.stars).toBeLessThanOrEqual(5)
      expect(ratingCount(p.id)).toBe(ratingCount(p.id))
    }
  })
})

describe('catalogue data', () => {
  it('has unique ids, positive prices and an M.R.P. above the price', () => {
    expect(new Set(products.map((p) => p.id)).size).toBe(products.length)
    for (const p of products) {
      expect(p.price).toBeGreaterThan(0)
      expect(p.mrp).toBeGreaterThan(p.price)
      expect(p.gallery.length).toBeGreaterThan(0)
    }
  })
})

describe('coupons and product filters', () => {
  it('gives about three in four products a sample coupon, always a real saving', () => {
    const couponList = couponProducts(products)
    expect(couponList.length).toBeGreaterThan(products.length / 2)
    expect(couponList.length).toBeLessThan(products.length)
    for (const p of couponList) expect(couponPrice(p)).toBeLessThan(p.price)
    expect(couponPercent({ id: 4 })).toBe(0)
  })

  it('applies every active filter, and none by default', () => {
    expect(filterProducts(products, NO_FILTER)).toHaveLength(products.length)
    const laptops = filterProducts(products, { ...NO_FILTER, category: 'Laptops' })
    expect(laptops.length).toBeGreaterThan(0)
    expect(laptops.every((p) => p.category === 'Laptops')).toBe(true)
    expect(filterProducts(products, { ...NO_FILTER, minRating: 4 }).every((p) => p.rating >= 4)).toBe(true)
    const cheap = filterProducts(products, { ...NO_FILTER, maxPrice: 100 })
    expect(cheap.length).toBeGreaterThan(0)
    expect(cheap.every((p) => p.price <= 100)).toBe(true)
    expect(filterProducts(products, { ...NO_FILTER, minPrice: 90000 }).every((p) => p.price >= 90000)).toBe(true)
    expect(filterProducts(products, { ...NO_FILTER, minDiscount: 101 })).toHaveLength(0)
    expect(filterProducts(products, { ...NO_FILTER, category: 'Laptops', maxPrice: 1 })).toHaveLength(0)
  })
})

describe('coupon rules', () => {
  const p = { id: 2, price: 1000, coupon: 10, couponEnds: '2027-01-31T18:29:59.999Z' }
  it('applies before the end date, once per product, and not after the end', () => {
    expect(couponPercent(p)).toBe(10)
    expect(couponPrice(p)).toBe(900)
    expect(couponPercent(p, new Set([2]))).toBe(0)
    expect(couponPrice(p, new Set([2]))).toBe(1000)
    expect(couponLive(p, Date.parse('2027-02-01T00:00:00Z'))).toBe(false)
  })
  it('the catalogue gives every product a valid coupon and end date', () => {
    for (const x of products) {
      expect([0, 5, 10, 15]).toContain(x.coupon)
      expect(Number.isNaN(Date.parse(x.couponEnds))).toBe(false)
    }
  })
})

describe('sortProducts', () => {
  const list = [{ id: 1, price: 300, mrp: 400, rating: 4 }, { id: 2, price: 100, mrp: 400, rating: 5 }, { id: 3, price: 200, mrp: 220, rating: 5 }]
  const ids = (key) => sortProducts(list, key).map((p) => p.id)
  it('sorts by price, rating (ties keep their order) and discount', () => {
    expect(ids('price-asc')).toEqual([2, 3, 1])
    expect(ids('price-desc')).toEqual([1, 3, 2])
    expect(ids('rating')).toEqual([2, 3, 1])
    expect(ids('discount')).toEqual([2, 1, 3])
  })
  it('keeps the catalogue order for featured or an unknown key, and never changes the input', () => {
    expect(ids('featured')).toEqual([1, 2, 3])
    expect(ids('<script>')).toEqual([1, 2, 3])
    ids('price-asc')
    expect(list.map((p) => p.id)).toEqual([1, 2, 3])
  })
})
