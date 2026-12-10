import { Router } from 'express'
import { getDashboardAnalyticsHandler } from '../controllers/analyticsController.js'
import { authenticate } from '../middleware/auth.js'
import { PERMISSIONS, requirePermission } from '../services/authorizationService.js'

const router = Router()

router.use(authenticate)

router.get(
  '/dashboard',
  requirePermission(PERMISSIONS.ANALYTICS_DASHBOARD),
  getDashboardAnalyticsHandler,
)

export { router as analyticsRouter }
