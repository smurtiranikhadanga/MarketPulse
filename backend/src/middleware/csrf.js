import crypto from 'node:crypto'
import { env } from '../config/env.js'
import { AppError } from '../utils/errors.js'

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS'])

export function generateCsrfToken() {
  return crypto.randomBytes(24).toString('hex')
}

export function setCsrfCookie(res, token = generateCsrfToken()) {
  res.cookie(env.csrfCookieName, token, {
    httpOnly: false,
    sameSite: 'lax',
    secure: env.isProduction,
    path: '/',
    maxAge: 24 * 60 * 60 * 1000,
  })
  return token
}

function timingSafeMatch(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string') return false
  const bufA = Buffer.from(a)
  const bufB = Buffer.from(b)
  if (bufA.length === 0 || bufA.length !== bufB.length) return false
  return crypto.timingSafeEqual(bufA, bufB)
}

export function csrfProtection(req, _res, next) {
  if (SAFE_METHODS.has(req.method)) {
    return next()
  }

  // Allow demo ERP event ingestion only when authenticated via the configured tracking key
  if (
    req.path === '/api/activities/track'
    && env.demoTrackingKey
    && req.headers['x-demo-tracking-key'] === env.demoTrackingKey
  ) {
    return next()
  }

  // Enforce CSRF token whenever a browser session cookie is present (or on cookie-setting auth mutations if cookie exists)
  const sessionCookie = req.cookies?.[env.sessionCookieName]
  if (!sessionCookie) {
    // If no session cookie yet, still require matching CSRF cookie/header when csrf cookie was issued
    const csrfCookie = req.cookies?.[env.csrfCookieName]
    if (!csrfCookie) {
      return next()
    }
    const headerToken = req.get('x-csrf-token')
    if (!timingSafeMatch(csrfCookie, headerToken)) {
      return next(new AppError('Invalid or missing CSRF token.', 403))
    }
    return next()
  }

  const csrfCookie = req.cookies?.[env.csrfCookieName]
  const headerToken = req.get('x-csrf-token')
  if (!timingSafeMatch(csrfCookie, headerToken)) {
    return next(new AppError('Invalid or missing CSRF token.', 403))
  }

  return next()
}
