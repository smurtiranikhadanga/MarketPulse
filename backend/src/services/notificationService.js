import { Notification } from '../models/Notification.js'
import { User } from '../models/User.js'
import { ROLES } from '../constants/enums.js'
import { emitNotificationToUser } from '../sockets/socketServer.js'

export async function createAndEmitNotification({
  userId,
  type,
  message,
  companyId = null,
  leadId = null,
  taskId = null,
  campaignId = null,
}) {
  if (!userId) return null

  const notification = await Notification.create({
    userId,
    type,
    message,
    companyId,
    leadId,
    taskId,
    campaignId,
  })

  emitNotificationToUser(userId, notification.toJSON())
  return notification
}

export async function notifyHighIntentStakeholders(company) {
  const recipients = await User.find({
    isActive: true,
    $or: [
      { role: { $in: [ROLES.ADMIN, ROLES.SALES_MANAGER] } },
      ...(company.assignedSalesRepId ? [{ _id: company.assignedSalesRepId }] : []),
    ],
  }).select('_id')

  const uniqueUserIds = [...new Set(recipients.map((user) => String(user._id)))]

  await Promise.all(
    uniqueUserIds.map((userId) =>
      createAndEmitNotification({
        userId,
        type: 'HighIntentCompany',
        message: `${company.companyName} reached High Intent (${company.intentScore}/100).`,
        companyId: company._id,
      }),
    ),
  )
}

