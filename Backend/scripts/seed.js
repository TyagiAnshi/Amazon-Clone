// Loads the catalogue into MongoDB. Reuses the frontend's data file so there is one source of truth until the frontend reads from the API.
import { loadConfig } from '../src/config.js'
import { connect, disconnect } from '../src/db.js'
import Product from '../src/models/Product.js'
import { products } from '../../Frontend/Amazon-Clone/src/data/products.js'

try {
  await connect(loadConfig().MONGODB_URI)
  await Product.bulkWrite(products.map((p) => ({ replaceOne: { filter: { id: p.id }, replacement: p, upsert: true } })))
  console.warn(`Seeded ${products.length} products`)
} catch (err) {
  console.error('Seed failed:', err.message)
  process.exitCode = 1
} finally {
  await disconnect()
}
