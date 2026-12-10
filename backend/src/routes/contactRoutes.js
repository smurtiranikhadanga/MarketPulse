import { Router } from 'express'
import {
  createContact,
  deleteContact,
  getContact,
  listContacts,
  updateContact,
} from '../controllers/contactController.js'
import { authenticate } from '../middleware/auth.js'
import { PERMISSIONS, requirePermission } from '../services/authorizationService.js'

const router = Router()

router.use(authenticate)

router.get('/', requirePermission(PERMISSIONS.CONTACTS_READ), listContacts)
router.post('/', requirePermission(PERMISSIONS.CONTACTS_WRITE), createContact)
router.get('/:id', requirePermission(PERMISSIONS.CONTACTS_READ), getContact)
router.put('/:id', requirePermission(PERMISSIONS.CONTACTS_WRITE), updateContact)
router.patch('/:id', requirePermission(PERMISSIONS.CONTACTS_WRITE), updateContact)
router.delete('/:id', requirePermission(PERMISSIONS.CONTACTS_DELETE), deleteContact)

export { router as contactRouter }
