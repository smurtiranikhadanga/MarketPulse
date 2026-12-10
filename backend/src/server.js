import http from 'node:http'
import { app } from './app.js'
import { connectDatabase, disconnectDatabase } from './config/db.js'
import { env, validateEnv } from './config/env.js'
import { closeSocketServer, initSocketServer } from './sockets/socketServer.js'

validateEnv()
await connectDatabase(env.mongodbUri)

const server = http.createServer(app)
initSocketServer(server)

server.listen(env.port, () => {
  process.stdout.write(`MarketPulse API listening on port ${env.port}\n`)
})

async function stop(signal) {
  closeSocketServer()
  server.close(async () => {
    await disconnectDatabase()
    process.stdout.write(`${signal}: server closed\n`)
    process.exit(0)
  })
}

process.on('SIGINT', () => stop('SIGINT'))
process.on('SIGTERM', () => stop('SIGTERM'))
