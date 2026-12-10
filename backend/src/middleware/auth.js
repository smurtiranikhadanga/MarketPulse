import jwt from 'jsonwebtoken'
import mongoose from 'mongoose'
import { env } from '../config/env.js'
import { User } from '../models/User.js'
import { AppError, asyncHandler } from '../utils/errors.js'
import { setCsrfCookie } from './csrf.js'

const SESSION_MAX_AGE_MS = 24 * 60 * 60 * 1000

export function signAuthToken(user) {
  return jwt.sign(
    {
      sub: String(user._id),
      role: user.role,
      tokenVersion: user.tokenVersion ?? 0,
    },
    env.jwtSecret,
    { expiresIn: env.jwtExpiresIn },
  )
}

export function setAuthCookies(res, token) {
  res.cookie(env.sessionCookieName, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: env.isProduction,
    path: '/',
    maxAge: SESSION_MAX_AGE_MS,
  })
  return setCsrfCookie(res)
}

export function clearAuthCookies(res) {
  res.clearCookie(env.sessionCookieName, {
    httpOnly: true,
    sameSite: 'lax',
    secure: env.isProduction,
    path: '/',
  })
  res.clearCookie(env.csrfCookieName, {
    httpOnly: false,
    sameSite: 'lax',
    secure: env.isProduction,
    path: '/',
  })
}

export function extractTokenFromRequest(req) {
  const cookieToken = req.cookies?.[env.sessionCookieName]
  if (cookieToken) return cookieToken

  const header = req.headers.authorization || ''
  if (header.startsWith('Bearer ')) {
    return header.slice(7).trim()
  }
  return ''
}

export async function verifyTokenAndLoadUser(token) {
  if (!token) {
    throw new AppError('Authentication required.', 401)
  }

  let decoded
  try {
    decoded = jwt.verify(token, env.jwtSecret)
  } catch {
    throw new AppError('Invalid or expired authentication token.', 401)
  }

  if (!decoded?.sub || !mongoose.isValidObjectId(decoded.sub)) {
    throw new AppError('Invalid or expired authentication token.', 401)
  }

  const user = await User.findById(decoded.sub).select('+tokenVersion')
  if (!user || !user.isActive) {
    throw new AppError('Account is inactive or no longer exists.', 401)
  }

  if ((decoded.tokenVersion ?? 0) !== (user.tokenVersion ?? 0)) {
    throw new AppError('Session has been invalidated. Please sign in again.', 401)
  }

  return user
}

export const authenticate = asyncHandler(async (req, _res, next) => {
  const token = extractTokenFromRequest(req)
  req.user = await verifyTokenAndLoadUser(token)
  next()
})

export function authorize(...allowedRoles) {
  return (req, _res, next) => {
    if (!req.user) {
      return next(new AppError('Authentication required.', 401))
    }
    if (!allowedRoles.includes(req.user.role)) {
      return next(new AppError('You do not have permission to perform this action.', 403))
    }
    return next()
  }
}

export const authenticateOrDemoKey = asyncHandler(async (req, _res, next) => {
  const token = extractTokenFromRequest(req)
  if (token) {
    req.user = await verifyTokenAndLoadUser(token)
    return next()
  }

  const trackingKey = req.headers['x-demo-tracking-key']
  if (env.demoTrackingKey && trackingKey === env.demoTrackingKey) {
    req.isDemoTracker = true
    return next()
  }

  throw new AppError('Authentication or valid tracking key is required.', 401)
})
