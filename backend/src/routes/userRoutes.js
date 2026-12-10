import { Router } from 'express'
import { ROLES } from '../constants/enums.js'
import { createUser, deactivateUser, listUsers, updateUser } from '../controllers/userController.js'
import { authenticate, authorize } from '../middleware/auth.js'

const router = Router()

router.use(authenticate)

router.get('/', authorize(ROLES.ADMIN, ROLES.SALES_MANAGER), listUsers)
router.post('/', authorize(ROLES.ADMIN), createUser)
router.put('/:id', authorize(ROLES.ADMIN, ROLES.SALES_MANAGER), updateUser)
router.patch('/:id', authorize(ROLES.ADMIN, ROLES.SALES_MANAGER), updateUser)
router.delete('/:id', authorize(ROLES.ADMIN), deactivateUser)

export { router as userRouter }
