import { Router } from 'express'
import { ROLES } from '../constants/enums.js'
import { createTask, deleteTask, listTasks, updateTask } from '../controllers/taskController.js'
import { authenticate, authorize } from '../middleware/auth.js'

const router = Router()

router.use(authenticate)
router.use(authorize(ROLES.ADMIN, ROLES.SALES_MANAGER, ROLES.SALES_REPRESENTATIVE))

router.get('/', listTasks)
router.post('/', createTask)
router.put('/:id', updateTask)
router.patch('/:id', updateTask)
router.delete('/:id', deleteTask)

export { router as taskRouter }
