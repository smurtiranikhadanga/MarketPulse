import { NOTIFICATION_TYPES } from '../constants/enums.js'
import { Notification } from '../models/Notification.js'
import { createAndEmitNotification } from './notificationService.js'

const DUE_SOON_WINDOW_MS = 48 * 60 * 60 * 1000

export function computeEffectiveTaskStatus(task, now = new Date()) {
  if (task.status === 'Completed') return 'Completed'
  const dueAt = new Date(task.dueAt)
  if (!Number.isNaN(dueAt.getTime()) && dueAt < now) {
    return 'Overdue'
  }
  return task.status
}

export function serializeTask(taskDoc, now = new Date()) {
  const plain = typeof taskDoc.toJSON === 'function' ? taskDoc.toJSON() : { ...taskDoc }
  return {
    ...plain,
    displayStatus: computeEffectiveTaskStatus(plain, now),
  }
}

export async function notifyIfTaskDueSoon(task) {
  if (!task || task.status === 'Completed' || !task.assignedToUserId) return

  const now = Date.now()
  const dueMs = new Date(task.dueAt).getTime()
  if (Number.isNaN(dueMs)) return

  if (dueMs - now <= DUE_SOON_WINDOW_MS) {
    const alreadyExists = await Notification.exists({
      userId: task.assignedToUserId,
      type: NOTIFICATION_TYPES.TASK_DUE_SOON,
      taskId: task._id,
    })

    if (!alreadyExists) {
      await createAndEmitNotification({
        userId: task.assignedToUserId,
        type: NOTIFICATION_TYPES.TASK_DUE_SOON,
        message: `Task "${task.title}" is due soon (${new Date(task.dueAt).toLocaleDateString('en-US')}).`,
        companyId: task.companyId || null,
        leadId: task.leadId || null,
        taskId: task._id,
      })
    }
  }
}

