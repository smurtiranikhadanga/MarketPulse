import { Server } from 'socket.io'
import { env } from '../config/env.js'
import { verifyTokenAndLoadUser } from '../middleware/auth.js'

let ioInstance = null

function parseCookieHeader(cookieHeader = '') {
  const cookies = {}
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=')
    if (idx === -1) continue
    const key = part.slice(0, idx).trim()
    const val = part.slice(idx + 1).trim()
    if (key) cookies[key] = decodeURIComponent(val)
  }
  return cookies
}

export function initSocketServer(httpServer) {
  ioInstance = new Server(httpServer, {
    cors: {
      origin: env.clientOrigin,
      credentials: true,
    },
  })

  ioInstance.use(async (socket, next) => {
    try {
      const cookies = parseCookieHeader(socket.handshake.headers?.cookie || '')
      const cookieToken = cookies[env.sessionCookieName]
      const authHeader = socket.handshake.headers?.authorization || ''
      const bearerToken = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : ''
      const token = cookieToken || socket.handshake.auth?.token || bearerToken

      const user = await verifyTokenAndLoadUser(token)
      socket.user = user
      next()
    } catch (error) {
      next(new Error(error.message || 'Unauthorized socket connection'))
    }
  })

  ioInstance.on('connection', (socket) => {
    const userRoom = `user:${String(socket.user._id)}`
    socket.join(userRoom)
  })

  return ioInstance
}

export function getSocketServer() {
  return ioInstance
}

export function emitNotificationToUser(userId, notification) {
  if (!ioInstance || !userId) return
  ioInstance.to(`user:${String(userId)}`).emit('notification:new', notification)
}

export function closeSocketServer() {
  if (ioInstance) {
    ioInstance.close()
    ioInstance = null
  }
}
