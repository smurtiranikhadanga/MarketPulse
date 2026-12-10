import crypto from 'node:crypto'
import { env } from '../config/env.js'
import { ROLES } from '../constants/enums.js'
import { clearAuthCookies, setAuthCookies, signAuthToken } from '../middleware/auth.js'
import { setCsrfCookie } from '../middleware/csrf.js'
import { User } from '../models/User.js'
import {
  authenticateWithGoogleIdToken,
  buildGoogleOAuthUrl,
  exchangeGoogleCodeForIdToken,
} from '../services/googleAuthService.js'
import { AppError, asyncHandler } from '../utils/errors.js'
import { sendSuccess } from '../utils/apiResponse.js'
import { hashPassword, validatePasswordStrength, verifyPassword } from '../utils/password.js'
import { assertRequiredString, validateOptionalEmail } from '../validators/common.js'

const OAUTH_STATE_COOKIE = 'mp_oauth_state'

export const getCsrfToken = asyncHandler(async (req, res) => {
  const existing = req.cookies?.[env.csrfCookieName]
  const csrfToken = setCsrfCookie(res, existing || undefined)
  return sendSuccess(res, { data: { csrfToken } })
})

export const getAuthProviders = asyncHandler(async (_req, res) => {
  return sendSuccess(res, {
    data: {
      googleEnabled: Boolean(env.googleClientId),
      googleClientId: env.googleClientId || null,
      googleRedirectEnabled: Boolean(env.googleClientId && env.googleClientSecret),
    },
  })
})

export const register = asyncHandler(async (req, res) => {
  const name = assertRequiredString(req.body.name, 'Name')
  const email = validateOptionalEmail(req.body.email, 'Email')
  if (!email) {
    throw new AppError('Valid email is required.', 400)
  }
  const password = validatePasswordStrength(req.body.password)

  const existing = await User.findOne({ email }).select('_id')
  if (existing) {
    throw new AppError('An account with this email already exists.', 409)
  }

  const passwordHash = await hashPassword(password)

  // Public self-registration creates Sales Representative only (no privileged role selection)
  const user = await User.create({
    name,
    email,
    passwordHash,
    authProvider: 'local',
    role: ROLES.SALES_REPRESENTATIVE,
    isActive: true,
  })

  const token = signAuthToken(user)
  const csrfToken = setAuthCookies(res, token)

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Registration successful.',
    data: { user: user.toJSON(), csrfToken },
  })
})

export const login = asyncHandler(async (req, res) => {
  const email = validateOptionalEmail(req.body.email, 'Email')
  const password = req.body.password
  if (!email || typeof password !== 'string' || !password) {
    throw new AppError('Email and password are required.', 400)
  }

  const user = await User.findOne({ email }).select('+passwordHash +tokenVersion')
  if (!user || !user.passwordHash) {
    throw new AppError('Invalid email or password.', 401)
  }
  if (!user.isActive) {
    throw new AppError('Account is deactivated. Contact an administrator.', 403)
  }

  const isMatch = await verifyPassword(password, user.passwordHash)
  if (!isMatch) {
    throw new AppError('Invalid email or password.', 401)
  }

  const token = signAuthToken(user)
  const csrfToken = setAuthCookies(res, token)

  return sendSuccess(res, {
    message: 'Signed in successfully.',
    data: { user: user.toJSON(), csrfToken },
  })
})

export const googleLogin = asyncHandler(async (req, res) => {
  const credential = req.body.credential || req.body.idToken
  const verifier = req.app.get('googleTokenVerifier')
  const user = await authenticateWithGoogleIdToken(credential, verifier)

  const token = signAuthToken(user)
  const csrfToken = setAuthCookies(res, token)

  return sendSuccess(res, {
    message: 'Signed in with Google successfully.',
    data: { user: user.toJSON(), csrfToken },
  })
})

export const startGoogleOAuthRedirect = asyncHandler(async (_req, res) => {
  const state = crypto.randomBytes(24).toString('hex')
  const url = buildGoogleOAuthUrl(state)

  res.cookie(OAUTH_STATE_COOKIE, state, {
    httpOnly: true,
    sameSite: 'lax',
    secure: env.isProduction,
    path: '/',
    maxAge: 10 * 60 * 1000,
  })

  return res.redirect(url)
})

export const handleGoogleOAuthCallback = asyncHandler(async (req, res) => {
  const { code, state, error: oauthError } = req.query
  const expectedState = req.cookies?.[OAUTH_STATE_COOKIE]
  res.clearCookie(OAUTH_STATE_COOKIE, { path: '/' })

  if (oauthError) {
    return res.redirect(`${env.clientOrigin}/login?error=google_access_denied`)
  }

  if (!state || !expectedState || state !== expectedState || typeof code !== 'string') {
    throw new AppError('Invalid OAuth state parameter.', 400)
  }

  const idToken = await exchangeGoogleCodeForIdToken(code)
  const verifier = req.app.get('googleTokenVerifier')
  const user = await authenticateWithGoogleIdToken(idToken, verifier)

  const token = signAuthToken(user)
  setAuthCookies(res, token)

  return res.redirect(`${env.clientOrigin}/dashboard`)
})

export const logout = asyncHandler(async (req, res) => {
  await User.findByIdAndUpdate(req.user._id, { $inc: { tokenVersion: 1 } })
  clearAuthCookies(res)
  return sendSuccess(res, { message: 'Signed out successfully.' })
})

export const getCurrentProfile = asyncHandler(async (req, res) => {
  const csrfToken = setCsrfCookie(res, req.cookies?.[env.csrfCookieName] || undefined)
  return sendSuccess(res, {
    data: { user: req.user.toJSON(), csrfToken },
  })
})

export const updateCurrentProfile = asyncHandler(async (req, res) => {
  const name = assertRequiredString(req.body.name, 'Name')
  const updated = await User.findByIdAndUpdate(
    req.user._id,
    { name },
    { new: true, runValidators: true },
  )
  return sendSuccess(res, {
    message: 'Profile updated successfully.',
    data: { user: updated.toJSON() },
  })
})

export const changePassword = asyncHandler(async (req, res) => {
  const currentPassword = req.body.currentPassword
  const newPassword = validatePasswordStrength(req.body.newPassword)

  const user = await User.findById(req.user._id).select('+passwordHash +tokenVersion')
  if (user.passwordHash) {
    if (typeof currentPassword !== 'string' || !currentPassword) {
      throw new AppError('Current password is required.', 400)
    }
    const matches = await verifyPassword(currentPassword, user.passwordHash)
    if (!matches) {
      throw new AppError('Current password is incorrect.', 401)
    }
  }

  user.passwordHash = await hashPassword(newPassword)
  user.tokenVersion = (user.tokenVersion ?? 0) + 1
  await user.save()

  const token = signAuthToken(user)
  const csrfToken = setAuthCookies(res, token)

  return sendSuccess(res, {
    message: 'Password updated successfully.',
    data: { user: user.toJSON(), csrfToken },
  })
})
