import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { authApi } from '../api/auth.js'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [status, setStatus] = useState('loading')
  const [sessionError, setSessionError] = useState('')

  const refresh = useCallback(async () => {
    setStatus('loading')
    setSessionError('')
    try {
      const data = await authApi.currentUser()
      setUser(data?.user ?? null)
      setStatus(data?.user ? 'authenticated' : 'anonymous')
    } catch (error) {
      if (error.status === 401) {
        setUser(null)
        setStatus('anonymous')
      } else {
        setSessionError(error.message)
        setStatus('error')
      }
    }
  }, [])

  useEffect(() => {
    refresh()
  }, [refresh])

  const login = useCallback(async (credentials) => {
    const data = await authApi.login(credentials)
    setUser(data?.user ?? null)
    setStatus('authenticated')
    return data?.user
  }, [])

  const register = useCallback(async (details) => {
    const data = await authApi.register(details)
    setUser(data?.user ?? null)
    setStatus('authenticated')
    return data?.user
  }, [])

  const logout = useCallback(async () => {
    try {
      await authApi.logout()
    } finally {
      setUser(null)
      setStatus('anonymous')
    }
  }, [])

  const value = useMemo(() => ({ user, status, sessionError, login, register, logout, refresh }), [
    user, status, sessionError, login, register, logout, refresh,
  ])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used within AuthProvider.')
  return context
}
