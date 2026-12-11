import { couponPercent } from '../data/coupons'
import { discountPercent } from './pricing'

export const NO_FILTER = { category: '', subcategory: '', minRating: 0, minPrice: 0, maxPrice: Infinity, minDiscount: 0, coupon: false }

// Pure, so the pages and the tests share one rule set. A product must pass every active filter.
export const filterProducts = (items, f) =>
  items.filter((p) => (!f.category || p.category === f.category)
    && (!f.subcategory || p.subcategory === f.subcategory)
    && p.rating >= f.minRating
    && p.price >= f.minPrice && p.price <= f.maxPrice
    && discountPercent(p) >= f.minDiscount
    && (!f.coupon || couponPercent(p) > 0))

const by = {
  'price-asc': (a, b) => a.price - b.price,
  'price-desc': (a, b) => b.price - a.price,
  rating: (a, b) => b.rating - a.rating,
  discount: (a, b) => discountPercent(b) - discountPercent(a),
}
// Returns a new array; an unknown key (or "featured") keeps the catalogue order. Equal items keep their order.
export const sortProducts = (items, key) => (by[key] ? [...items].sort(by[key]) : items)
