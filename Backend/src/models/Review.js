import mongoose from 'mongoose'

const reviewSchema = new mongoose.Schema(
  {
    productId: { type: Number, required: true, index: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    name: { type: String, required: true },
    stars: { type: Number, required: true, min: 1, max: 5 },
    headline: { type: String, required: true, maxlength: 80 },
    body: { type: String, required: true, maxlength: 1000 },
    verified: { type: Boolean, default: false }, // the writer had a (not cancelled) order for this product when saving
  },
  { timestamps: true },
)
reviewSchema.index({ productId: 1, user: 1 }, { unique: true }) // one review per person per product

export default mongoose.model('Review', reviewSchema)
