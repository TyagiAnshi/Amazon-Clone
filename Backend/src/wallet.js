import { HttpError } from './middleware/errors.js'
import User from './models/User.js'
import WalletTxn from './models/WalletTxn.js'
import { WALLET_MAX } from './rules.js'

// Every balance change is one atomic update with its rule in the filter, so two requests at once cannot overspend or overfill.
const record = (user, kind, reason, amount, balanceAfter, orderId) => WalletTxn.create({ user, kind, reason, amount, balanceAfter, orderId })

export async function balanceOf(userId) {
  return (await User.findById(userId, 'balance').lean())?.balance ?? 0
}

export async function addMoney(userId, amount) {
  // a missing balance field (older accounts) counts as 0
  const user = await User.findOneAndUpdate({ _id: userId, $or: [{ balance: { $lte: WALLET_MAX - amount } }, { balance: { $exists: false } }] }, { $inc: { balance: amount } }, { returnDocument: 'after', projection: 'balance' }).lean()
  if (!user) throw new HttpError(400, 'WALLET_FULL', `Your balance can hold at most ₹${WALLET_MAX.toLocaleString('en-IN')}.`)
  await record(userId, 'credit', 'topup', amount, user.balance)
  return user.balance
}

// Takes `amount` only if the balance covers it. Returns false if not. The statement line is written by `recordOrderDebit`
// once the order exists, so a refused order leaves no trace.
export async function debit(userId, amount) {
  return Boolean(await User.findOneAndUpdate({ _id: userId, balance: { $gte: amount } }, { $inc: { balance: -amount } }, { projection: '_id' }).lean())
}
export async function recordOrderDebit(userId, amount, orderId) {
  await record(userId, 'debit', 'order', amount, await balanceOf(userId), orderId)
}

// Puts money back without a statement line (an order that failed after the debit)
export const credit = (userId, amount) => User.updateOne({ _id: userId }, { $inc: { balance: amount } })

export async function refund(userId, amount, orderId) {
  const user = await User.findOneAndUpdate({ _id: userId }, { $inc: { balance: amount } }, { returnDocument: 'after', projection: 'balance' }).lean()
  await record(userId, 'credit', 'refund', amount, user.balance, orderId)
}
