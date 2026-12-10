import { Router } from 'express'
import { ROLES } from '../constants/enums.js'
import {
  addLeadNote,
  createLead,
  getLead,
  listLeads,
  updateLead,
} from '../controllers/leadController.js'
import { authenticate, authorize } from '../middleware/auth.js'

const router = Router()

router.use(authenticate)
router.use(authorize(ROLES.ADMIN, ROLES.SALES_MANAGER, ROLES.SALES_REPRESENTATIVE))

router.get('/', listLeads)
router.post('/', createLead)
router.get('/:id', getLead)
router.put('/:id', updateLead)
router.patch('/:id', updateLead)
router.post('/:id/notes', addLeadNote)

export { router as leadRouter }
