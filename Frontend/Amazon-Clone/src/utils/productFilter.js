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
