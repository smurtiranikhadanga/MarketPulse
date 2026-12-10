import { Router } from 'express'
import { createTask, deleteTask, listTasks, updateTask } from '../controllers/taskController.js'
import { authenticate } from '../middleware/auth.js'
import { PERMISSIONS, requirePermission } from '../services/authorizationService.js'

const router = Router()

router.use(authenticate)

router.get('/', requirePermission(PERMISSIONS.TASKS_READ), listTasks)
router.post('/', requirePermission(PERMISSIONS.TASKS_WRITE), createTask)
router.put('/:id', requirePermission(PERMISSIONS.TASKS_WRITE), updateTask)
router.patch('/:id', requirePermission(PERMISSIONS.TASKS_WRITE), updateTask)
router.delete('/:id', requirePermission(PERMISSIONS.TASKS_WRITE), deleteTask)

export { router as taskRouter }
