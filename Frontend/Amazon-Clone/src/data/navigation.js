import { products } from './products'
import { discountPercent } from '../utils/pricing'

const sortedBy = (score) => [...products].sort((a, b) => score(b) - score(a))
const inCategories = (...names) => products.filter((p) => names.includes(p.category))

// Order and labels of the Grocery tabs; `slug` matches `subcategory` on the products
export const groceryTabs = [
  { slug: 'fruit-vegetables', label: 'Fruit & vegetables' },
  { slug: 'dairy-eggs', label: 'Dairy & eggs' },
  { slug: 'meat-fish', label: 'Meat & fish' },
  { slug: 'pantry', label: 'Pantry' },
  { slug: 'drinks', label: 'Drinks' },
  { slug: 'household-pets', label: 'Household & pets' },
]

// A section without `list` has no products in this demo yet; one with `to` is a page of its own
export const sections = [
  { slug: 'deals', label: 'Today’s Deals', list: () => sortedBy(discountPercent) },
  { slug: 'coupons', label: 'Coupons', to: '/coupons' },
  { slug: 'amazon-pay', label: 'Amazon Pay', to: '/amazon-pay' },
  { slug: 'grocery', label: 'Grocery', list: () => inCategories('Groceries'), tabs: groceryTabs },
  { slug: 'mobiles', label: 'Mobiles', list: () => inCategories('Smartphones', 'Mobile Accessories', 'Tablets') },
  { slug: 'electronics', label: 'Electronics', list: () => inCategories('Smartphones', 'Mobile Accessories', 'Tablets', 'Laptops') },
  { slug: 'bestsellers', label: 'Bestsellers', list: () => sortedBy((p) => p.rating) },
  { slug: 'customer-service', label: 'Customer Service', to: '/customer-service' },
]
