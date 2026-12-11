// Filter and sort choices shared by the Search and Grocery pages
export const priceBuckets = [
  { label: 'All', min: 0, max: Infinity }, { label: 'Under ₹100', min: 0, max: 99 }, { label: '₹100 - ₹200', min: 100, max: 200 },
  { label: '₹200 - ₹500', min: 200, max: 500 }, { label: '₹500 - ₹1,000', min: 500, max: 1000 }, { label: 'Over ₹1,000', min: 1001, max: Infinity },
]

export const discountSteps = [0, 10, 25, 35, 50, 60, 70]

export const sortOptions = [['featured', 'Featured'], ['price-asc', 'Price: Low to High'], ['price-desc', 'Price: High to Low'], ['rating', 'Avg. Customer Review'], ['discount', 'Biggest Discount']]
