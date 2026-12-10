import { Router } from 'express'
import { ROLES } from '../constants/enums.js'
import {
  createContact,
  deleteContact,
  getContact,
  listContacts,
  updateContact,
} from '../controllers/contactController.js'
import { authenticate, authorize } from '../middleware/auth.js'

const router = Router()

router.use(authenticate)

router.get(
  '/',
  authorize(ROLES.ADMIN, ROLES.SALES_MANAGER, ROLES.SALES_REPRESENTATIVE, ROLES.MARKETING_MANAGER),
  listContacts,
)
router.post('/', authorize(ROLES.ADMIN, ROLES.SALES_MANAGER, ROLES.SALES_REPRESENTATIVE), createContact)
router.get(
  '/:id',
  authorize(ROLES.ADMIN, ROLES.SALES_MANAGER, ROLES.SALES_REPRESENTATIVE, ROLES.MARKETING_MANAGER),
  getContact,
)
router.put('/:id', authorize(ROLES.ADMIN, ROLES.SALES_MANAGER, ROLES.SALES_REPRESENTATIVE), updateContact)
router.patch('/:id', authorize(ROLES.ADMIN, ROLES.SALES_MANAGER, ROLES.SALES_REPRESENTATIVE), updateContact)
router.delete('/:id', authorize(ROLES.ADMIN, ROLES.SALES_MANAGER), deleteContact)

export { router as contactRouter }
