import { createApp } from './app.js'
import { loadConfig } from './config.js'
import { connect, disconnect } from './db.js'

let server
try {
  const config = loadConfig()
  await connect(config.MONGODB_URI)
  server = createApp(config).listen(config.PORT, () => console.warn(`API listening on port ${config.PORT}`))
} catch (err) {
  console.error('Failed to start:', err.message)
  process.exit(1)
}

// Stop taking requests, then close the database, so in-flight requests finish
const shutdown = () => server.close(() => disconnect().finally(() => process.exit(0)))
process.on('SIGINT', shutdown)
process.on('SIGTERM', shutdown)
