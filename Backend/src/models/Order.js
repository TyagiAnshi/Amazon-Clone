import mongoose from 'mongoose'

// Items keep the title and the price paid (after any coupon) as they were when ordered, so later catalogue changes never rewrite history
const itemSchema = new mongoose.Schema({ productId: Number, title: String, qty: Number, price: Number, couponPercent: Number }, { _id: false })

const orderSchema = new mongoose.Schema(
  {
    orderId: { type: String, required: true, unique: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    items: { type: [itemSchema], required: true },
    payment: { type: String, required: true },
    couponCode: String, // promo code used, if any (DEC-053)
    codeOff: { type: Number, default: 0 }, // rupees the code took off, on top of the product coupons in the item prices
    status: { type: String, enum: ['placed', 'cancelled'], default: 'placed' }, // orders made before this field count as placed
    cancelledAt: Date,
    address: { fullName: String, phone: String, pincode: String, line1: String, city: String, state: String },
  },
  { timestamps: true },
)

export default mongoose.model('Order', orderSchema)
