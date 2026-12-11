import mongoose from 'mongoose'

// One line of the wallet statement. Written after the balance changes, so the balance is always the truth and this is the record.
const txnSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    kind: { type: String, enum: ['credit', 'debit'], required: true },
    reason: { type: String, enum: ['topup', 'order', 'refund'], required: true },
    amount: { type: Number, required: true, min: 1 },
    balanceAfter: { type: Number, required: true, min: 0 },
    orderId: String,
  },
  { timestamps: { createdAt: true, updatedAt: false }, versionKey: false },
)
txnSchema.index({ user: 1, createdAt: -1 })

export default mongoose.model('WalletTxn', txnSchema)
