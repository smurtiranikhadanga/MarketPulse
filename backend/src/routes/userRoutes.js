import { Router } from 'express'
import { ROLES } from '../constants/enums.js'
import { createUser, deactivateUser, listUsers, updateUser } from '../controllers/userController.js'
import { authenticate } from '../middleware/auth.js'
import { authorizeRoles } from '../middleware/authorizeRoles.js'

const router = Router()

router.use(authenticate)

router.get('/', authorizeRoles(ROLES.ADMIN, ROLES.SALES_MANAGER), listUsers)
router.post('/', authorizeRoles(ROLES.ADMIN), createUser)
router.put('/:id', authorizeRoles(ROLES.ADMIN, ROLES.SALES_MANAGER), updateUser)
router.patch('/:id', authorizeRoles(ROLES.ADMIN, ROLES.SALES_MANAGER), updateUser)
router.delete('/:id', authorizeRoles(ROLES.ADMIN), deactivateUser)

export { router as userRouter }
