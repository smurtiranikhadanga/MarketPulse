import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { API_BASE_URL, getApiErrorMessage } from '../../api/client.js'
import { useAuth } from '../../context/AuthContext.jsx'

function sanitizeRedirectPath(rawPath, fallback = '/dashboard') {
  if (typeof rawPath !== 'string') return fallback
  const trimmed = rawPath.trim()
  if (!trimmed || !trimmed.startsWith('/') || trimmed.startsWith('//') || trimmed.startsWith('/\\')) {
    return fallback
  }
  return trimmed
}

export function GoogleSignInButton({ onError, redirectTo = '/dashboard' }) {
  const safeRedirectTo = sanitizeRedirectPath(redirectTo)
  const { providers, loginWithGoogleCredential } = useAuth()
  const navigate = useNavigate()
  const buttonContainerRef = useRef(null)
  const [submitting, setSubmitting] = useState(false)
  const [gsiReady, setGsiReady] = useState(false)

  useEffect(() => {
    const clientId = providers?.googleClientId
    if (!clientId) return undefined

    let cancelled = false

    const initializeGoogle = () => {
      if (cancelled || !window.google?.accounts?.id || !buttonContainerRef.current) return
      window.google.accounts.id.initialize({
        client_id: clientId,
        callback: async (response) => {
          if (!response?.credential) return
          setSubmitting(true)
          try {
            await loginWithGoogleCredential(response.credential)
            navigate(safeRedirectTo, { replace: true })
          } catch (err) {
            onError?.(getApiErrorMessage(err, 'Google sign-in failed.'))
          } finally {
            setSubmitting(false)
          }
        },
      })
      buttonContainerRef.current.innerHTML = ''
      window.google.accounts.id.renderButton(buttonContainerRef.current, {
        theme: 'filled_black',
        size: 'large',
        shape: 'rectangular',
        width: 340,
        text: 'continue_with',
      })
      setGsiReady(true)
    }

    if (window.google?.accounts?.id) {
      initializeGoogle()
      return () => {
        cancelled = true
      }
    }

    const existingScript = document.querySelector('script[src="https://accounts.google.com/gsi/client"]')
    if (existingScript) {
      existingScript.addEventListener('load', initializeGoogle)
      return () => {
        cancelled = true
        existingScript.removeEventListener('load', initializeGoogle)
      }
    }

    const script = document.createElement('script')
    script.src = 'https://accounts.google.com/gsi/client'
    script.async = true
    script.defer = true
    script.onload = initializeGoogle
    document.head.appendChild(script)

    return () => {
      cancelled = true
    }
  }, [providers?.googleClientId, loginWithGoogleCredential, navigate, onError, safeRedirectTo])

  const handleFallbackClick = () => {
    if (providers?.googleRedirectEnabled) {
      window.location.href = `${API_BASE_URL}/auth/google/url?redirectTo=${encodeURIComponent(safeRedirectTo)}`
      return
    }
    onError?.(
      'Google OAuth client ID is not configured yet. Set GOOGLE_CLIENT_ID in backend/.env and VITE_GOOGLE_CLIENT_ID in frontend/.env.',
    )
  }

  return (
    <div className="space-y-2">
      {providers?.googleClientId && (
        <div ref={buttonContainerRef} className={`flex justify-center ${gsiReady ? '' : 'hidden'}`} />
      )}

      {(!providers?.googleClientId || !gsiReady) && (
        <button
          type="button"
          disabled={submitting}
          onClick={handleFallbackClick}
          className="flex h-11 w-full items-center justify-center gap-3 rounded-xl border border-white/15 bg-white/[0.06] px-4 text-sm font-semibold text-white transition-colors hover:border-brand-500/60 hover:bg-white/[0.11] disabled:opacity-60"
        >
          <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5 shrink-0">
            <path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5a5.6 5.6 0 0 1-2.4 3.6v3h3.9c2.3-2.1 3.5-5.2 3.5-8.8Z" />
            <path fill="#34A853" d="M12 24c3.2 0 6-1.1 8-2.9l-3.9-3c-1.1.7-2.5 1.2-4.1 1.2-3.1 0-5.8-2.1-6.8-5H1.2v3.1A12 12 0 0 0 12 24Z" />
            <path fill="#FBBC05" d="M5.2 14.3a7.2 7.2 0 0 1 0-4.6V6.6H1.2a12 12 0 0 0 0 10.8l4-3.1Z" />
            <path fill="#EA4335" d="M12 4.7c1.8 0 3.3.6 4.6 1.8l3.4-3.4A12 12 0 0 0 1.2 6.6l4 3.1c1-2.9 3.7-5 6.8-5Z" />
          </svg>
          <span>{submitting ? 'Signing in...' : 'Continue with Google'}</span>
        </button>
      )}
    </div>
  )
}
