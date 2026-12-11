// Filter groups for the Coupons page that no product data backs yet, so they are shown but not connected (DEC-041).
// The names follow Amazon's Gift Cards filter list supplied by the owner.
export const displayFilters = [
  { title: 'Brands', options: ['boAt', 'Amazon Pay', 'Samsung', 'Desidiya'] },
  { title: 'Amazon Prime', options: ['Prime Eligible'] },
  { title: 'Delivery Day', options: ['Get It Today', 'Get It by Tomorrow'] },
  { title: 'Deals & Discounts', options: ['All Discounts', 'Buy More, Save More', 'Coupons', 'Today’s Deals'] },
  { title: 'Pay On Delivery', options: ['Eligible for Pay On Delivery'] },
  { title: 'Recipient', options: ['Father', 'For Her', 'For Him', 'Husband', 'Brother', 'Sister', 'Boss', 'Colleague', 'Daughter', 'Friend', 'Grandparent', 'Mother', 'Son', 'Student', 'Teacher', 'Wife'] },
  { title: 'Seller', options: ['PineLabs', 'GyFTR !', 'Pine Labs Ltd!!', 'ETrade Online', 'Pine Labs Ltd', 'ETrade Online QCom', 'Razorpay Technologies Private Limited'] },
  { title: 'Delivery Type', options: ['eGift Cards', 'Physical Gift Cards'] },
  { title: 'Availability', options: ['Include Out of Stock'] },
  { title: 'Language', options: ['English'] },
  { title: 'Country of Origin', options: ['India', 'China', 'United States', 'Vietnam'] },
  {
    title: 'Categories',
    options: ['Restaurants', 'Amazon Gift Cards', 'Apps', 'Baby Products', 'Beauty', 'Clothing', 'Electronics', 'Fashion Accessories', 'Health', 'Jewellery', 'Kitchen & Home', 'PC & Video Games', 'Shoes & Bags', 'Stores', 'Travel & Leisure', 'Watches'],
  },
  {
    title: 'Occasion',
    options: ['Just Because', 'Birthday', 'Anniversary', 'Christmas', 'Congratulations', 'Diwali', 'Dussehra', 'Easter', 'Father’s Day', 'Friendship', 'Graduation', 'Housewarming', 'Love', 'Mother’s Day', 'Navaratri', 'New Beginnings', 'Onam', 'Raksha Bandhan', 'Thank You & Appreciation', 'Valentine’s Day', 'Women’s Day'],
  },
  { title: 'New Arrivals', options: ['Last 30 days', 'Last 90 days'] },
]
