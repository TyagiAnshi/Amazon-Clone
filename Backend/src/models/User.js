import mongoose from 'mongoose'

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 60 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, maxlength: 120 },
    passwordHash: { type: String, required: true, select: false }, // never returned unless asked for by name
    cart: { type: [new mongoose.Schema({ productId: Number, qty: Number }, { _id: false })], default: [] },
    wishlist: { type: [Number], default: [] },
    // Saved delivery addresses (at most MAX_ADDRESSES). A missing or stale `defaultAddress` means the first one.
    addresses: { type: [new mongoose.Schema({ fullName: String, phone: String, pincode: String, line1: String, city: String, state: String })], default: [] },
    balance: { type: Number, default: 0, min: 0 }, // Amazon Pay wallet, whole rupees; only changed by atomic $inc (wallet.js)
    defaultAddress: mongoose.Schema.Types.ObjectId,
  },
  // optimisticConcurrency makes two simultaneous cart edits fail loudly instead of silently losing one
  { timestamps: true, optimisticConcurrency: true },
)

export default mongoose.model('User', userSchema)
