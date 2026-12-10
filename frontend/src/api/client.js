import axios from 'axios'

export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api'
export const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000'
export const DEMO_TRACKING_KEY = import.meta.env.VITE_DEMO_TRACKING_KEY || ''

let cachedCsrfToken = ''

function readCookie(name) {
  if (typeof document === 'undefined') return ''
  const parts = document.cookie.split('; ')
  for (const part of parts) {
    const idx = part.indexOf('=')
    if (idx === -1) continue
    const key = part.slice(0, idx)
    if (key === name) {
      return decodeURIComponent(part.slice(idx + 1))
    }
  }
  return ''
}

export function setClientCsrfToken(token) {
  if (typeof token === 'string' && token) {
    cachedCsrfToken = token
  }
}

export function clearClientCsrfToken() {
  cachedCsrfToken = ''
}

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
})

export async function ensureCsrfToken() {
  const fromCookie = readCookie('mp_csrf')
  if (fromCookie) {
    cachedCsrfToken = fromCookie
    return fromCookie
  }
  if (cachedCsrfToken) return cachedCsrfToken
  const response = await apiClient.get('/auth/csrf-token')
  const token = response.data?.data?.csrfToken || ''
  cachedCsrfToken = token
  return token
}

apiClient.interceptors.request.use(async (config) => {
  const method = (config.method || 'get').toUpperCase()
  const isMutation = !['GET', 'HEAD', 'OPTIONS'].includes(method)

  if (isMutation && !config.headers['X-Demo-Tracking-Key']) {
    let csrf = readCookie('mp_csrf') || cachedCsrfToken
    if (!csrf && !config.url?.includes('/auth/csrf-token')) {
      csrf = await ensureCsrfToken()
    }
    if (csrf) {
      config.headers['X-CSRF-Token'] = csrf
    }
  }
  return config
})

apiClient.interceptors.response.use(
  (response) => {
    const nextCsrf = response.data?.data?.csrfToken
    if (nextCsrf) setClientCsrfToken(nextCsrf)
    return response
  },
  (error) => {
    const status = error.response?.status
    const url = error.config?.url || ''
    const isAuthProbe = url.includes('/auth/me') || url.includes('/auth/login') || url.includes('/auth/google')
    if (status === 401 && !isAuthProbe && typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('marketpulse:unauthorized'))
    }
    return Promise.reject(error)
  },
)

export function getApiErrorMessage(error, fallback = 'Request failed. Please try again.') {
  return error?.response?.data?.message || error?.message || fallback
}
