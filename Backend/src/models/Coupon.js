import mongoose from 'mongoose'

// A promo code (DEC-053): percent off the cart total, capped, with a minimum order and an end date. `usedBy` holds the
// shoppers who have used it; claiming is one atomic update, so a shopper cannot use it twice.
const couponSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true, uppercase: true, trim: true },
    percent: { type: Number, required: true, min: 1, max: 90 },
    maxOff: { type: Number, required: true, min: 1 }, // most rupees it may take off
    minOrder: { type: Number, required: true, min: 0 },
    expires: { type: Date, required: true },
    usedBy: { type: [mongoose.Schema.Types.ObjectId], default: [] },
  },
  { versionKey: false },
)

export default mongoose.model('Coupon', couponSchema)
