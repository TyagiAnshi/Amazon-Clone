import { Router } from 'express'
import { z } from 'zod'
import WalletTxn from '../models/WalletTxn.js'
import { TOPUP_MAX } from '../rules.js'
import { addMoney, balanceOf } from '../wallet.js'

const topUpBody = z.strictObject({ amount: z.number().int('Enter a whole number of rupees.').min(1, 'Enter an amount of at least ₹1.').max(TOPUP_MAX, `You can add at most ₹${TOPUP_MAX.toLocaleString('en-IN')} at a time.`) })

const publicTxn = (t) => ({ id: String(t._id), kind: t.kind, reason: t.reason, amount: t.amount, balanceAfter: t.balanceAfter, orderId: t.orderId ?? null, date: t.createdAt.toISOString() })
const statement = async (userId) => ({ balance: await balanceOf(userId), transactions: (await WalletTxn.find({ user: userId }).sort({ createdAt: -1, _id: -1 }).limit(50)).map(publicTxn) })

export default function walletRoutes() {
  const router = Router()
  router.get('/', async (req, res) => res.json(await statement(req.userId)))
  // Free and instant: this is a demo, no real money moves
  router.post('/topup', async (req, res) => {
    await addMoney(req.userId, topUpBody.parse(req.body).amount)
    res.status(201).json(await statement(req.userId))
  })
  return router
}
