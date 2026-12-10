import { Router } from 'express'
import {
  addLeadNote,
  createLead,
  getLead,
  listLeads,
  updateLead,
} from '../controllers/leadController.js'
import { authenticate } from '../middleware/auth.js'
import { PERMISSIONS, requirePermission } from '../services/authorizationService.js'

const router = Router()

router.use(authenticate)

router.get('/', requirePermission(PERMISSIONS.LEADS_READ), listLeads)
router.post('/', requirePermission(PERMISSIONS.LEADS_WRITE), createLead)
router.get('/:id', requirePermission(PERMISSIONS.LEADS_READ), getLead)
router.put('/:id', requirePermission(PERMISSIONS.LEADS_WRITE), updateLead)
router.patch('/:id', requirePermission(PERMISSIONS.LEADS_WRITE), updateLead)
router.post('/:id/notes', requirePermission(PERMISSIONS.LEADS_WRITE), addLeadNote)

export { router as leadRouter }
