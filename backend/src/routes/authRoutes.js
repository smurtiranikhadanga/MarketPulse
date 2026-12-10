import { Router } from 'express'
import rateLimit from 'express-rate-limit'
import { env } from '../config/env.js'
import {
  changePassword,
  getAuthProviders,
  getCsrfToken,
  getCurrentProfile,
  googleLogin,
  handleGoogleOAuthCallback,
  login,
  logout,
  register,
  startGoogleOAuthRedirect,
  updateCurrentProfile,
} from '../controllers/authController.js'
import { authenticate } from '../middleware/auth.js'

const router = Router()
router.use((_req, res, next) => {
  res.set('Cache-Control', 'no-store')
  next()
})

const signInLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  skip: () => env.isTest,
  message: { success: false, message: 'Too many attempts. Please try again later.' },
})

const registrationLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  skip: () => env.isTest,
  message: { success: false, message: 'Too many registration attempts. Please try again later.' },
})

router.get('/csrf-token', getCsrfToken)
router.get('/providers', getAuthProviders)
router.post('/register', registrationLimiter, register)
router.post('/login', signInLimiter, login)
router.post('/google', signInLimiter, googleLogin)
router.get('/google/url', signInLimiter, startGoogleOAuthRedirect)
router.get('/google/callback', handleGoogleOAuthCallback)
router.post('/logout', authenticate, logout)
router.get('/me', authenticate, getCurrentProfile)
router.patch('/me', authenticate, updateCurrentProfile)
router.put('/me', authenticate, updateCurrentProfile)
router.patch('/password', authenticate, changePassword)
router.put('/change-password', authenticate, changePassword)

export { router as authRouter }
