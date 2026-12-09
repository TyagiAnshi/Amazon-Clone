export const discountPercent = ({ price, mrp }) => Math.round((1 - price / mrp) * 100)

// most units of one product a single order may hold
export const maxQty = ({ stock }) => Math.min(10, stock)
