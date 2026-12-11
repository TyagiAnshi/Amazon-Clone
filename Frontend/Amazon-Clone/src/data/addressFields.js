// The delivery address form, shared by Checkout and the saved-addresses page. The server checks the same rules.
export const addressFields = [
  { name: 'fullName', label: 'Full name', autoComplete: 'name', maxLength: 80 },
  { name: 'phone', label: 'Mobile number', type: 'tel', autoComplete: 'tel-national', maxLength: 10, inputMode: 'numeric' },
  { name: 'pincode', label: 'Pincode', autoComplete: 'postal-code', maxLength: 6, inputMode: 'numeric' },
  { name: 'line1', label: 'Flat, house no., street', autoComplete: 'address-line1', maxLength: 150 },
  { name: 'city', label: 'Town / City', autoComplete: 'address-level2', maxLength: 60 },
  { name: 'state', label: 'State', autoComplete: 'address-level1', maxLength: 60 },
]
export const PINCODE = /^[1-9]\d{5}$/
export const addressRules = {
  fullName: [(v) => v.length >= 2, 'Enter your full name.'],
  phone: [(v) => /^[6-9]\d{9}$/.test(v), 'Enter a valid 10-digit mobile number.'],
  pincode: [(v) => PINCODE.test(v), 'Enter a valid 6-digit pincode.'],
  line1: [(v) => v.length >= 5, 'Enter your address (at least 5 characters).'],
  city: [(v) => v.length >= 2, 'Enter your town or city.'],
  state: [(v) => v.length >= 2, 'Enter your state.'],
}
