import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { apiClient, clearClientCsrfToken, ensureCsrfToken, setClientCsrfToken } from '../api/client.js'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const [providers, setProviders] = useState({
    googleEnabled: Boolean(import.meta.env.VITE_GOOGLE_CLIENT_ID),
    googleClientId: import.meta.env.VITE_GOOGLE_CLIENT_ID || null,
    googleRedirectEnabled: false,
  })

  const refreshUser = useCallback(async () => {
    try {
      const [meRes, provRes] = await Promise.allSettled([
        apiClient.get('/auth/me'),
        apiClient.get('/auth/providers'),
      ])

      if (provRes.status === 'fulfilled' && provRes.value.data?.data) {
        setProviders(provRes.value.data.data)
      }

      if (meRes.status === 'fulfilled' && meRes.value.data?.data?.user) {
        setUser(meRes.value.data.data.user)
        if (meRes.value.data.data.csrfToken) {
          setClientCsrfToken(meRes.value.data.data.csrfToken)
        }
      } else {
        setUser(null)
      }
    } catch {
      setUser(null)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    refreshUser()
  }, [refreshUser])

  useEffect(() => {
    const handleUnauthorized = () => {
      clearClientCsrfToken()
      setUser(null)
    }
    window.addEventListener('marketpulse:unauthorized', handleUnauthorized)
    return () => window.removeEventListener('marketpulse:unauthorized', handleUnauthorized)
  }, [])

  const login = useCallback(async ({ email, password }) => {
    await ensureCsrfToken()
    const res = await apiClient.post('/auth/login', { email, password })
    const loggedInUser = res.data?.data?.user ?? null
    setUser(loggedInUser)
    return loggedInUser
  }, [])

  const register = useCallback(async ({ name, email, password }) => {
    await ensureCsrfToken()
    const res = await apiClient.post('/auth/register', { name, email, password })
    const registeredUser = res.data?.data?.user ?? null
    setUser(registeredUser)
    return registeredUser
  }, [])

  const loginWithGoogleCredential = useCallback(async (credential) => {
    await ensureCsrfToken()
    const res = await apiClient.post('/auth/google', { credential })
    const googleUser = res.data?.data?.user ?? null
    setUser(googleUser)
    return googleUser
  }, [])

  const logout = useCallback(async () => {
    try {
      await apiClient.post('/auth/logout')
    } finally {
      clearClientCsrfToken()
      setUser(null)
    }
  }, [])

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        providers,
        setUser,
        refreshUser,
        login,
        register,
        loginWithGoogleCredential,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider.')
  }
  return ctx
}
