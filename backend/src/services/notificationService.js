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
  let teamManagerId = null
  if (company.assignedSalesRepId) {
    const rep = await User.findById(company.assignedSalesRepId).select('managerId').lean()
    teamManagerId = rep?.managerId || null
  }

  const orConditions = [{ role: ROLES.ADMIN }]
  if (teamManagerId) {
    orConditions.push({ _id: teamManagerId, role: ROLES.SALES_MANAGER })
  }
  if (company.assignedSalesRepId) {
    orConditions.push({ _id: company.assignedSalesRepId })
  }

  const recipients = await User.find({
    isActive: true,
    $or: orConditions,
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

