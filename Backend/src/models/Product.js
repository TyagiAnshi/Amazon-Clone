import mongoose from 'mongoose'

// `id` is the numeric id the frontend already uses in its URLs (/product/:id)
const productSchema = new mongoose.Schema(
  {
    id: { type: Number, required: true, unique: true },
    title: { type: String, required: true },
    price: { type: Number, required: true, min: 0 },
    mrp: { type: Number, required: true, min: 0 },
    rating: { type: Number, required: true, min: 0, max: 5 },
    category: { type: String, required: true, index: true },
    subcategory: { type: String, index: true }, // optional; only groceries use it so far
    description: String,
    warranty: String,
    shipping: String,
    returns: String,
    sku: String,
    stock: { type: Number, required: true, min: 0 },
    dimensions: String,
    image: String,
    gallery: [String],
  },
  { versionKey: false },
)

export default mongoose.model('Product', productSchema)
