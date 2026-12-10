import { Router } from 'express'
import { createUser, deactivateUser, listUsers, updateUser } from '../controllers/userController.js'
import { authenticate } from '../middleware/auth.js'
import { PERMISSIONS, requirePermission } from '../services/authorizationService.js'

const router = Router()

router.use(authenticate)

router.get('/', requirePermission(PERMISSIONS.USERS_LIST), listUsers)
router.post('/', requirePermission(PERMISSIONS.USERS_CREATE), createUser)
router.put('/:id', requirePermission(PERMISSIONS.USERS_UPDATE), updateUser)
router.patch('/:id', requirePermission(PERMISSIONS.USERS_UPDATE), updateUser)
router.delete('/:id', requirePermission(PERMISSIONS.USERS_DEACTIVATE), deactivateUser)

export { router as userRouter }
