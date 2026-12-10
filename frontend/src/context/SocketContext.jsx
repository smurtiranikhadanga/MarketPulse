import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import { io } from 'socket.io-client'
import { apiClient, SOCKET_URL } from '../api/client.js'
import { useAuth } from './AuthContext.jsx'

const SocketContext = createContext(null)

export function SocketProvider({ children }) {
  const { user } = useAuth()
  const [unreadCount, setUnreadCount] = useState(0)
  const [latestNotification, setLatestNotification] = useState(null)
  const socketRef = useRef(null)

  const refreshUnreadCount = useCallback(async () => {
    if (!user) {
      setUnreadCount(0)
      return
    }
    try {
      const res = await apiClient.get('/notifications', { params: { limit: 1, unreadOnly: 'true' } })
      setUnreadCount(res.data?.data?.unreadCount ?? 0)
    } catch {
      // Ignore transient unread count errors
    }
  }, [user])

  useEffect(() => {
    if (!user) {
      if (socketRef.current) {
        socketRef.current.disconnect()
        socketRef.current = null
      }
      setUnreadCount(0)
      setLatestNotification(null)
      return undefined
    }

    refreshUnreadCount()

    const socket = io(SOCKET_URL, {
      withCredentials: true,
      transports: ['websocket', 'polling'],
      reconnectionAttempts: 5,
    })

    socketRef.current = socket

    const handleNotification = (notification) => {
      setLatestNotification(notification)
      setUnreadCount((count) => count + 1)
    }

    socket.on('notification:new', handleNotification)

    return () => {
      socket.off('notification:new', handleNotification)
      socket.disconnect()
      socketRef.current = null
    }
  }, [user, refreshUnreadCount])

  return (
    <SocketContext.Provider
      value={{
        unreadCount,
        setUnreadCount,
        latestNotification,
        refreshUnreadCount,
      }}
    >
      {children}
    </SocketContext.Provider>
  )
}

export function useSocket() {
  const ctx = useContext(SocketContext)
  if (!ctx) {
    throw new Error('useSocket must be used inside SocketProvider.')
  }
  return ctx
}
