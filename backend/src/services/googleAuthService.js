import { OAuth2Client } from 'google-auth-library'
import { env } from '../config/env.js'
import { ROLES } from '../constants/enums.js'
import { User } from '../models/User.js'
import { AppError } from '../utils/errors.js'

let cachedClient = null

function getGoogleOAuthClient() {
  if (!env.googleClientId) {
    throw new AppError('Google OAuth is not configured on this server (missing GOOGLE_CLIENT_ID).', 503)
  }
  if (!cachedClient) {
    cachedClient = new OAuth2Client(
      env.googleClientId,
      env.googleClientSecret || undefined,
      env.googleRedirectUri,
    )
  }
  return cachedClient
}

export async function defaultGoogleTokenVerifier(idToken) {
  const client = getGoogleOAuthClient()
  const ticket = await client.verifyIdToken({
    idToken,
    audience: env.googleClientId,
  })
  return ticket.getPayload()
}

export function buildGoogleOAuthUrl(state) {
  const client = getGoogleOAuthClient()
  if (!env.googleClientSecret) {
    throw new AppError('Google OAuth redirect flow requires GOOGLE_CLIENT_SECRET.', 503)
  }
  return client.generateAuthUrl({
    access_type: 'online',
    scope: ['openid', 'email', 'profile'],
    state,
    prompt: 'select_account',
  })
}

export async function exchangeGoogleCodeForIdToken(code) {
  const client = getGoogleOAuthClient()
  if (!env.googleClientSecret) {
    throw new AppError('Google OAuth code exchange requires GOOGLE_CLIENT_SECRET.', 503)
  }
  const { tokens } = await client.getToken(code)
  if (!tokens?.id_token) {
    throw new AppError('Google did not return an ID token.', 401)
  }
  return tokens.id_token
}

export async function authenticateWithGoogleIdToken(idToken, verifier = defaultGoogleTokenVerifier) {
  if (typeof idToken !== 'string' || !idToken.trim()) {
    throw new AppError('Google ID token credential is required.', 400)
  }

  let payload
  try {
    payload = await verifier(idToken.trim())
  } catch (err) {
    if (err instanceof AppError) throw err
    throw new AppError('Invalid or expired Google identity token.', 401)
  }

  if (!payload || !payload.sub || !payload.email || payload.email_verified !== true) {
    throw new AppError('Google account must have a verified email address.', 401)
  }

  if (
    payload.iss !== undefined
    && !['accounts.google.com', 'https://accounts.google.com'].includes(payload.iss)
  ) {
    throw new AppError('Invalid Google token issuer.', 401)
  }

  if (payload.aud !== undefined && env.googleClientId) {
    const audiences = Array.isArray(payload.aud) ? payload.aud : [payload.aud]
    if (!audiences.includes(env.googleClientId)) {
      throw new AppError('Google token audience mismatch.', 401)
    }
  }

  if (payload.exp !== undefined && (!Number.isFinite(payload.exp) || payload.exp * 1000 <= Date.now())) {
    throw new AppError('Google identity token has expired.', 401)
  }

  const normalizedEmail = payload.email.trim().toLowerCase()
  let user = await User.findOne({ googleSub: payload.sub }).select('+tokenVersion')
  if (!user) {
    user = await User.findOne({ email: normalizedEmail }).select('+tokenVersion')
  }

  if (user) {
    if (!user.isActive) {
      throw new AppError('Account is deactivated. Contact an administrator.', 403)
    }

    if (user.googleSub && user.googleSub !== payload.sub) {
      throw new AppError('Google account identity does not match the linked account.', 409)
    }

    let changed = false
    if (!user.googleSub) {
      user.googleSub = payload.sub
      changed = true
    }
    if (payload.picture && user.avatarUrl !== payload.picture) {
      user.avatarUrl = payload.picture
      changed = true
    }
    if (changed) {
      await user.save()
    }
    return user
  }

  // First-time Google sign-in creates a Sales Representative only (no privileged role elevation)
  user = await User.create({
    name: payload.name?.trim() || normalizedEmail.split('@')[0],
    email: normalizedEmail,
    authProvider: 'google',
    googleSub: payload.sub,
    avatarUrl: payload.picture || undefined,
    role: ROLES.SALES_REPRESENTATIVE,
    isActive: true,
  })

  return user
}
