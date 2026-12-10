import { Router } from 'express'
import { ROLES } from '../constants/enums.js'
import {
  addCampaignAccounts,
  createCampaign,
  deleteCampaign,
  getCampaignDetails,
  listCampaigns,
  removeCampaignAccount,
  updateCampaign,
} from '../controllers/campaignController.js'
import { authenticate, authorize } from '../middleware/auth.js'

const router = Router()

router.use(authenticate)

router.get('/', authorize(ROLES.ADMIN, ROLES.MARKETING_MANAGER, ROLES.SALES_MANAGER), listCampaigns)
router.post('/', authorize(ROLES.ADMIN, ROLES.MARKETING_MANAGER), createCampaign)
router.get('/:id', authorize(ROLES.ADMIN, ROLES.MARKETING_MANAGER, ROLES.SALES_MANAGER), getCampaignDetails)
router.put('/:id', authorize(ROLES.ADMIN, ROLES.MARKETING_MANAGER), updateCampaign)
router.patch('/:id', authorize(ROLES.ADMIN, ROLES.MARKETING_MANAGER), updateCampaign)
router.delete('/:id', authorize(ROLES.ADMIN, ROLES.MARKETING_MANAGER), deleteCampaign)
router.post('/:id/accounts', authorize(ROLES.ADMIN, ROLES.MARKETING_MANAGER), addCampaignAccounts)
router.delete('/:id/accounts/:companyId', authorize(ROLES.ADMIN, ROLES.MARKETING_MANAGER), removeCampaignAccount)

export { router as campaignRouter }
