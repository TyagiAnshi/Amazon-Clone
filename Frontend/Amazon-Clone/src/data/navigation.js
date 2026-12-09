import { products } from './products'
import { discountPercent } from '../utils/pricing'

const sortedBy = (score) => [...products].sort((a, b) => score(b) - score(a))
const inCategories = (...names) => products.filter((p) => names.includes(p.category))

// A section without `list` has no products in this demo yet
export const sections = [
  { slug: 'deals', label: 'Today’s Deals', list: () => sortedBy(discountPercent) },
  { slug: 'coupons', label: 'Coupons' },
  { slug: 'amazon-pay', label: 'Amazon Pay' },
  { slug: 'grocery', label: 'Grocery' },
  { slug: 'gift-cards', label: 'Gift Cards' },
  { slug: 'prime', label: 'Prime' },
  { slug: 'mobiles', label: 'Mobiles', list: () => inCategories('Mobile Accessories', 'Tablets') },
  { slug: 'electronics', label: 'Electronics', list: () => inCategories('Mobile Accessories', 'Tablets', 'Laptops') },
  { slug: 'bestsellers', label: 'Bestsellers', list: () => sortedBy((p) => p.rating) },
  { slug: 'customer-service', label: 'Customer Service' },
]
