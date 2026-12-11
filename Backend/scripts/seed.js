// Loads the catalogue into MongoDB. Reuses the frontend's data file so there is one source of truth until the frontend reads from the API.
import { connect, disconnect } from '../src/db.js'
import Coupon from '../src/models/Coupon.js'
import Product from '../src/models/Product.js'
import { products } from '../../Frontend/Amazon-Clone/src/data/products.js'

try {
  // Only the database address is needed here, so JWT_SECRET and CLIENT_ORIGIN are not required to seed
  if (!process.env.MONGODB_URI) throw new Error('MONGODB_URI is not set')
  await connect(process.env.MONGODB_URI)
  await Product.bulkWrite(products.map((p) => ({ replaceOne: { filter: { id: p.id }, replacement: p, upsert: true } })))
  console.warn(`Seeded ${products.length} products`)
  // Sample promo codes. Re-running keeps who has used each one (only the rules are reset).
  const codes = [
    { code: 'WELCOME10', percent: 10, maxOff: 500, minOrder: 999 },
    { code: 'FESTIVE15', percent: 15, maxOff: 1500, minOrder: 4999 },
    { code: 'SAVE5', percent: 5, maxOff: 200, minOrder: 499 },
  ].map((c) => ({ ...c, expires: new Date('2027-01-31T18:29:59.999Z') }))
  await Coupon.bulkWrite(codes.map((c) => ({ updateOne: { filter: { code: c.code }, update: { $set: c }, upsert: true } })))
  console.warn(`Seeded ${codes.length} promo codes`)
} catch (err) {
  console.error('Seed failed:', err.message)
  process.exitCode = 1
} finally {
  await disconnect()
}
