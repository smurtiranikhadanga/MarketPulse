import { connectDatabase, disconnectDatabase } from '../config/db.js'
import { env } from '../config/env.js'
import { bootstrapInitialAdmin } from '../services/adminBootstrapService.js'

async function main() {
  if (!env.mongodbUri) {
    throw new Error('MONGODB_URI environment variable is required to bootstrap the initial Admin.')
  }

  await connectDatabase(env.mongodbUri)
  try {
    const admin = await bootstrapInitialAdmin()
    process.stdout.write(`Initial Admin account created for ${admin.email} (id: ${admin._id}).\n`)
  } finally {
    await disconnectDatabase()
  }
}

main().catch((error) => {
  process.stderr.write(`Admin bootstrap failed: ${error.message}\n`)
  process.exitCode = 1
})
