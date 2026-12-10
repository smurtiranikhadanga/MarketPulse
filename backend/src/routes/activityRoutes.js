import { Router } from 'express'
import rateLimit from 'express-rate-limit'
import { env } from '../config/env.js'
import {
  associateVisitorWithCompany,
  listActivities,
  recordActivityHandler,
} from '../controllers/activityController.js'
import { authenticate, authenticateOrDemoKey } from '../middleware/auth.js'
import { PERMISSIONS, requirePermission } from '../services/authorizationService.js'

const router = Router()

const trackingLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 120,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  skip: () => env.isTest,
  message: { success: false, message: 'Too many activity events. Please slow down.' },
})

router.post('/track', trackingLimiter, authenticateOrDemoKey, recordActivityHandler)
router.post('/', trackingLimiter, authenticateOrDemoKey, recordActivityHandler)

router.get(
  '/',
  authenticate,
  requirePermission(PERMISSIONS.ACTIVITIES_READ),
  listActivities,
)
router.post(
  '/associate-visitor',
  authenticate,
  requirePermission(PERMISSIONS.ACTIVITIES_ASSOCIATE_VISITOR),
  associateVisitorWithCompany,
)

export { router as activityRouter }
