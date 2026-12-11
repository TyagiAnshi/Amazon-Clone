import { discountPercent } from '../utils/pricing'

const sortedBy = (products, score) => [...products].sort((a, b) => score(b) - score(a))
const inCategories = (products, ...names) => products.filter((p) => names.includes(p.category))

// A section without `list` has no products in this demo yet; one with `to` is a page of its own.
// `list(products)` gets the catalogue from the store.
export const sections = [
  { slug: 'deals', label: 'Today’s Deals', list: (ps) => sortedBy(ps, discountPercent) },
  { slug: 'coupons', label: 'Coupons', to: '/coupons' },
  { slug: 'amazon-pay', label: 'Amazon Pay', to: '/amazon-pay' },
  { slug: 'grocery', label: 'Grocery', to: '/grocery' },
  { slug: 'mobiles', label: 'Mobiles', list: (ps) => inCategories(ps, 'Smartphones', 'Mobile Accessories', 'Tablets') },
  { slug: 'electronics', label: 'Electronics', list: (ps) => inCategories(ps, 'Smartphones', 'Mobile Accessories', 'Tablets', 'Laptops') },
  { slug: 'bestsellers', label: 'Bestsellers', list: (ps) => sortedBy(ps, (p) => p.rating) },
  { slug: 'customer-service', label: 'Customer Service', to: '/customer-service' },
]
