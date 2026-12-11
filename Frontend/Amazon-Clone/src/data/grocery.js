// Sidebar and page content for the Grocery page. Category slugs match `subcategory` on the grocery products.
export const groceryCategories = [
  ['bakery', 'Bakery'], ['breakfast-cereal', 'Breakfast Cereal'], ['canned-jarred', 'Canned & Jarred Food'], ['coffee-tea-beverages', 'Coffee, Tea & Beverages'],
  ['cooking-baking', 'Cooking & Baking Supplies'], ['dairy-eggs', 'Dairy, Eggs & Plant-Based Alternatives'], ['dried-fruits-nuts', 'Dried Fruits, Nuts & Seeds'],
  ['fresh-fruits-vegetables', 'Fresh Fruits & Vegetables'], ['frozen', 'Frozen'], ['hampers-gifts', 'Hampers & Gourmet Gifts'], ['jams-honey-spreads', 'Jams, Honey & Spreads'],
  ['meat-substitutes', 'Meat Subsitutes'], ['meat-poultry-seafood', 'Meat, Poultry & Seafood'], ['pasta-noodles', 'Pasta & Noodles'], ['pickles', 'Pickles'],
  ['ready-to-eat', 'Ready To Eat & Cook'], ['rice-flour-pulses', 'Rice, Flour & Pulses'], ['snacks-sweets', 'Snacks & Sweets'],
  ['household-pets', 'Household & pets'], // not in Amazon's list: holds the non-food items of our catalogue
].map(([slug, label]) => ({ slug, label }))

// Round tiles: [category slug, label, title of the product whose photo is shown]
export const groceryTiles = [
  ['fresh-fruits-vegetables', 'Fruit & vegetables', 'Apple'], ['coffee-tea-beverages', 'Beverages', 'Juice'], ['dairy-eggs', 'Dairy & eggs', 'Milk'], ['meat-poultry-seafood', 'Meat & seafood', 'Beef Steak'],
  ['cooking-baking', 'Oils & cooking', 'Cooking Oil'], ['rice-flour-pulses', 'Staples', 'Rice'], ['jams-honey-spreads', 'Honey & spreads', 'Honey Jar'], ['household-pets', 'Household & pets', 'Cat Food'],
]

export const priceBuckets = [
  { label: 'All', min: 0, max: Infinity }, { label: 'Under ₹100', min: 0, max: 99 }, { label: '₹100 - ₹200', min: 100, max: 200 },
  { label: '₹200 - ₹500', min: 200, max: 500 }, { label: '₹500 - ₹1,000', min: 500, max: 1000 }, { label: 'Over ₹1,000', min: 1001, max: Infinity },
]

export const discountSteps = [0, 10, 25, 35, 50, 60, 70]

// Groups no product data backs yet: shown disabled (DEC-042). Names follow the owner's pasted Amazon list, repeats removed.
export const groceryDisplayFilters = [
  { title: 'Amazon Prime', options: ['Prime Eligible'] },
  { title: 'Delivery Day', options: ['Get It Today', 'Get It by Tomorrow'] },
  { title: 'Brands', options: ['NIVEA', 'Amul', 'Amazon Brand - Vedaka', 'Tata Sampann', 'Amazon Brand – Presto!', 'Fresh', 'FORTUNE', 'Dove', 'Pintola'] },
  { title: 'More Deals & Discounts', options: ['All Discounts', 'Buy More, Save More', 'Today’s Deals'] },
  { title: 'Seller', options: ['Amazon Retail QCom', 'RK World Infocom Pvt Ltd', 'Amazon Retail', 'Quality Desk', 'RK World Infocom Pvt Ltd QCom', 'Cougar International', 'ChocoMart'] },
  { title: 'Grocery', options: ['Made for Amazon', 'Top Brands'] },
  { title: 'Diet Type', options: ['Vegan', 'Gluten Free', 'Plant Based', 'Halal', 'Keto', 'Kosher', 'Paleo'] },
  { title: 'Food Preference', options: ['Vegetarian', 'Non-Vegetarian'] },
  { title: 'New Arrivals', options: ['Last 30 days', 'Last 90 days'] },
  { title: 'Top Brands in Grocery', options: ['Top Brands'] },
  { title: 'Availability', options: ['Include Out of Stock'] },
  {
    title: 'Specialty',
    options: ['Natural', 'Organic', 'No Preservatives', 'Alcohol Free', 'Dairy Free', 'Fair Trade', 'Fat Free', 'Free Range', 'Grass-Fed', 'Halal', 'High in Protein', 'Kosher', 'Lactose Free', 'Low Acid', 'Low Carb',
      'Low Fat', 'Low Sodium', 'No Added Salt', 'No Added Sugar', 'No Artificial Colours', 'No Artificial Flavour', 'No Genetic Engineering', 'Non-GMO', 'Nut Free', 'Pre-cooked', 'Probiotic', 'Seafood Free',
      'Shade-Grown', 'Suitable for Diabetics', 'Suitable for Vegans', 'Wheat Free'],
  },
  { title: 'Pay On Delivery', options: ['Eligible for Pay On Delivery'] },
  {
    title: 'Country of Origin',
    options: ['India', 'United States', 'United Kingdom', 'China', 'Italy', 'Thailand', 'United Arab Emirates', 'Malaysia', 'Switzerland', 'South Korea', 'Spain', 'Afghanistan', 'Japan', 'Germany', 'Indonesia',
      'Vietnam', 'Australia', 'Saudi Arabia', 'Ireland', 'France', 'Turkey', 'Singapore', 'Poland', 'Sri Lanka', 'Canada', 'Egypt', 'Pakistan', 'Netherlands', 'Belgium', 'Jordan', 'Greece', 'Argentina', 'Peru',
      'Bahrain', 'Brazil', 'British Indian Ocean Territory', 'Iran', 'American Samoa'],
  },
  { title: 'Cuisine', options: ['American', 'Chinese', 'English', 'French', 'Indian', 'Italian', 'Japanese', 'Korean', 'Lebanese', 'Mexican', 'Middle Eastern', 'South American', 'Spanish', 'Thai', 'Continental'] },
  { title: 'Customizable Products', options: ['Customizable'] },
]
