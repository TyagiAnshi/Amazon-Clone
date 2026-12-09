const inr = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 })

export const formatPrice = (amount) => (Number.isFinite(amount) ? inr.format(amount) : '—')
