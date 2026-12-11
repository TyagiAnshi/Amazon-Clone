import { discountPercent } from './pricing'

export const NO_FILTER = { category: '', minRating: 0, minPrice: 0, maxPrice: Infinity, minDiscount: 0 }

// Pure, so the page and the tests share one rule set. A product must pass every active filter.
export const filterProducts = (items, f) =>
  items.filter((p) => (!f.category || p.category === f.category)
    && p.rating >= f.minRating
    && p.price >= f.minPrice && p.price <= f.maxPrice
    && discountPercent(p) >= f.minDiscount)
