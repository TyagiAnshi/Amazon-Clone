// Tiles for the Amazon Pay hub. Icons are plain emoji, not Amazon's artwork. None of these services exist in the demo.
export const payShortcuts = [['➕', 'Add Money'], ['🎁', 'Add Gift Card'], ['⚙️', 'Account Settings']]

export const paySections = [
  { title: 'Travel', tiles: [['✈️', 'Flights'], ['🚌', 'Bus Tickets'], ['🚆', 'Trains'], ['🏨', 'Hotels']] },
  { title: 'Recharges', tiles: [['📱', 'Mobile Recharge'], ['🍎', 'App Store Code'], ['📡', 'DTH Recharge'], ['▶️', 'Google Play Recharge']] },
  {
    title: 'Bill Payments',
    tiles: [['💡', 'Electricity'], ['📲', 'Mobile Postpaid'], ['💳', 'Credit Card Bill'], ['🏦', 'Loan Repayment'], ['🛢️', 'LPG'], ['🛡️', 'Insurance Premium'], ['🔥', 'Piped Gas'],
      ['💧', 'Water Bill'], ['☎️', 'Landline'], ['🌐', 'Broadband'], ['🏛️', 'Municipal Tax'], ['📺', 'Cable TV'], ['🎓', 'Education Fees']],
  },
  { title: 'Daily Transit', tiles: [['🚗', 'Amazon Pay ICICI FASTag'], ['🏷️', 'FASTag Recharge'], ['🚇', 'Metro Recharge']] },
  { title: 'Insurance', tiles: [['🚙', 'Car Insurance'], ['🛵', 'Bike Insurance'], ['❤️', 'Health Insurance']] },
  {
    title: 'Gift cards and Vouchers',
    tiles: [['🎁', 'Add Gift Card'], ['🎴', 'Gift Cards'], ['🎟️', 'Amazon Vouchers'], ['🏷️', 'Brand Vouchers'], ['🎂', 'Birthday Giftcards'], ['💍', 'Wedding Giftcards'], ['💼', 'Corporate Gifting']],
  },
  {
    title: 'Manage',
    tiles: [['🧾', 'Your Transactions'], ['👑', 'Your Rewards'], ['📅', 'EMI'], ['💳', 'Your Saved Cards'], ['❓', 'Help and FAQs'], ['⚠️', 'Lodge a complaint'], ['📄', 'Complaint History']],
  },
]

export const payBanners = ['Pay anyone, anywhere', 'Pay bills or recharge', 'Order food, medicines & more', 'Book train tickets']
