import { Router } from 'express'
import {
  addCampaignAccounts,
  createCampaign,
  deleteCampaign,
  getCampaignDetails,
  listCampaigns,
  removeCampaignAccount,
  updateCampaign,
} from '../controllers/campaignController.js'
import { authenticate } from '../middleware/auth.js'
import { PERMISSIONS, requirePermission } from '../services/authorizationService.js'

const router = Router()

router.use(authenticate)

router.get('/', requirePermission(PERMISSIONS.CAMPAIGNS_READ), listCampaigns)
router.post('/', requirePermission(PERMISSIONS.CAMPAIGNS_MANAGE), createCampaign)
router.get('/:id', requirePermission(PERMISSIONS.CAMPAIGNS_READ), getCampaignDetails)
router.put('/:id', requirePermission(PERMISSIONS.CAMPAIGNS_MANAGE), updateCampaign)
router.patch('/:id', requirePermission(PERMISSIONS.CAMPAIGNS_MANAGE), updateCampaign)
router.delete('/:id', requirePermission(PERMISSIONS.CAMPAIGNS_MANAGE), deleteCampaign)
router.post('/:id/accounts', requirePermission(PERMISSIONS.CAMPAIGNS_MANAGE), addCampaignAccounts)
router.delete('/:id/accounts/:companyId', requirePermission(PERMISSIONS.CAMPAIGNS_MANAGE), removeCampaignAccount)

export { router as campaignRouter }
