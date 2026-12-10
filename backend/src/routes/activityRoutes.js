import { Router } from 'express'
import rateLimit from 'express-rate-limit'
import { ROLES } from '../constants/enums.js'
import {
  associateVisitorWithCompany,
  listActivities,
  recordActivityHandler,
} from '../controllers/activityController.js'
import { authenticate, authenticateOrDemoKey, authorize } from '../middleware/auth.js'

const router = Router()

const trackingLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 120,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { success: false, message: 'Too many activity events. Please slow down.' },
})

router.post('/track', trackingLimiter, authenticateOrDemoKey, recordActivityHandler)
router.post('/', trackingLimiter, authenticateOrDemoKey, recordActivityHandler)

router.get(
  '/',
  authenticate,
  authorize(ROLES.ADMIN, ROLES.SALES_MANAGER, ROLES.SALES_REPRESENTATIVE, ROLES.MARKETING_MANAGER),
  listActivities,
)
router.post(
  '/associate-visitor',
  authenticate,
  authorize(ROLES.ADMIN, ROLES.SALES_MANAGER, ROLES.SALES_REPRESENTATIVE),
  associateVisitorWithCompany,
)

export { router as activityRouter }
