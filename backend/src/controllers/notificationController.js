import { Notification } from '../models/Notification.js'
import { AppError, asyncHandler } from '../utils/errors.js'
import { sendSuccess } from '../utils/apiResponse.js'
import { assertValidObjectId, parsePagination } from '../validators/common.js'

export const listNotifications = asyncHandler(async (req, res) => {
  const filter = { userId: req.user._id }
  if (req.query.unreadOnly === 'true') {
    filter.readAt = null
  }

  const { page, limit, skip } = parsePagination(req.query, { defaultLimit: 30 })

  const [notifications, total, unreadCount] = await Promise.all([
    Notification.find(filter)
      .populate('companyId', 'companyName')
      .populate('campaignId', 'campaignName')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Notification.countDocuments(filter),
    Notification.countDocuments({ userId: req.user._id, readAt: null }),
  ])

  return sendSuccess(res, {
    data: { notifications, unreadCount },
    meta: { page, limit, total, totalPages: Math.ceil(total / limit) || 1 },
  })
})

export const markNotificationRead = asyncHandler(async (req, res) => {
  const notificationId = assertValidObjectId(req.params.id, 'notification ID')
  const notification = await Notification.findById(notificationId)
  if (!notification) {
    throw new AppError('Notification not found.', 404)
  }

  if (String(notification.userId) !== String(req.user._id)) {
    throw new AppError('You cannot modify another user’s notification.', 403)
  }

  if (!notification.readAt) {
    notification.readAt = new Date()
    await notification.save()
  }

  return sendSuccess(res, {
    message: 'Notification marked as read.',
    data: { notification: notification.toJSON() },
  })
})

export const markAllNotificationsRead = asyncHandler(async (req, res) => {
  await Notification.updateMany(
    { userId: req.user._id, readAt: null },
    { $set: { readAt: new Date() } },
  )

  return sendSuccess(res, {
    message: 'All notifications marked as read.',
  })
})

