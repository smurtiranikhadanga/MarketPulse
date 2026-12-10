import { Router } from 'express'
import { ROLES } from '../constants/enums.js'
import {
  createContact,
  deleteContact,
  getContact,
  listContacts,
  updateContact,
} from '../controllers/contactController.js'
import { authenticate } from '../middleware/auth.js'
import { authorizeRoles } from '../middleware/authorizeRoles.js'

const router = Router()

router.use(authenticate)

router.get('/', authorizeRoles(ROLES.ADMIN, ROLES.SALES_MANAGER, ROLES.SALES_REPRESENTATIVE), listContacts)
router.post('/', authorizeRoles(ROLES.ADMIN, ROLES.SALES_MANAGER, ROLES.SALES_REPRESENTATIVE), createContact)
router.get('/:id', authorizeRoles(ROLES.ADMIN, ROLES.SALES_MANAGER, ROLES.SALES_REPRESENTATIVE), getContact)
router.put('/:id', authorizeRoles(ROLES.ADMIN, ROLES.SALES_MANAGER, ROLES.SALES_REPRESENTATIVE), updateContact)
router.patch('/:id', authorizeRoles(ROLES.ADMIN, ROLES.SALES_MANAGER, ROLES.SALES_REPRESENTATIVE), updateContact)
router.delete('/:id', authorizeRoles(ROLES.ADMIN), deleteContact)

export { router as contactRouter }
