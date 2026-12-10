import { Router } from 'express'
import { ROLES } from '../constants/enums.js'
import { getDashboardAnalyticsHandler } from '../controllers/analyticsController.js'
import { authenticate, authorize } from '../middleware/auth.js'

const router = Router()

router.use(authenticate)

router.get(
  '/dashboard',
  authorize(ROLES.ADMIN, ROLES.SALES_MANAGER, ROLES.SALES_REPRESENTATIVE, ROLES.MARKETING_MANAGER),
  getDashboardAnalyticsHandler,
)

export { router as analyticsRouter }
