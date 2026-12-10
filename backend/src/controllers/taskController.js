import { ROLES, TASK_STORED_STATUSES, TASK_USER_STATUSES } from '../constants/enums.js'
import { Company } from '../models/Company.js'
import { Lead } from '../models/Lead.js'
import { Task } from '../models/Task.js'
import { User } from '../models/User.js'
import { notifyIfTaskDueSoon, serializeTask } from '../services/taskService.js'
import { AppError, asyncHandler } from '../utils/errors.js'
import { sendSuccess } from '../utils/apiResponse.js'
import { assertRequiredString, assertValidObjectId, parsePagination } from '../validators/common.js'

async function validateTaskAssociations({ assignedToUserId, companyId, leadId }) {
  assertValidObjectId(assignedToUserId, 'assignedToUserId')
  const assignee = await User.findById(assignedToUserId).select('role isActive')
  if (!assignee || !assignee.isActive) {
    throw new AppError('Task assignee must be an active user.', 400)
  }

  let resolvedCompanyId = companyId ? assertValidObjectId(companyId, 'companyId') : null
  const resolvedLeadId = leadId ? assertValidObjectId(leadId, 'leadId') : null

  if (!resolvedCompanyId && !resolvedLeadId) {
    throw new AppError('Task must be associated with a company or a lead.', 400)
  }

  if (resolvedCompanyId) {
    const companyExists = await Company.exists({ _id: resolvedCompanyId })
    if (!companyExists) {
      throw new AppError('Referenced company not found.', 404)
    }
  }

  if (resolvedLeadId) {
    const lead = await Lead.findById(resolvedLeadId).select('companyId')
    if (!lead) {
      throw new AppError('Referenced lead not found.', 404)
    }
    if (resolvedCompanyId && String(lead.companyId) !== String(resolvedCompanyId)) {
      throw new AppError('Lead must belong to the selected company.', 400)
    }
    if (!resolvedCompanyId) {
      resolvedCompanyId = lead.companyId
    }
  }

  return { assignedToUserId: assignee._id, companyId: resolvedCompanyId, leadId: resolvedLeadId }
}

export const listTasks = asyncHandler(async (req, res) => {
  const now = new Date()
  const filter = {}

  if (req.user.role === ROLES.SALES_REPRESENTATIVE) {
    filter.assignedToUserId = req.user._id
  } else if (req.query.assignedToUserId) {
    filter.assignedToUserId = assertValidObjectId(req.query.assignedToUserId, 'assignedToUserId')
  }

  if (req.query.companyId) {
    filter.companyId = assertValidObjectId(req.query.companyId, 'companyId')
  }
  if (req.query.leadId) {
    filter.leadId = assertValidObjectId(req.query.leadId, 'leadId')
  }

  if (req.query.status && TASK_USER_STATUSES.includes(req.query.status)) {
    if (req.query.status === 'Overdue') {
      filter.status = { $ne: 'Completed' }
      filter.dueAt = { $lt: now }
    } else if (req.query.status === 'Completed') {
      filter.status = 'Completed'
    } else {
      filter.status = req.query.status
      filter.dueAt = { $gte: now }
    }
  }

  const { page, limit, skip } = parsePagination(req.query)

  const [rawTasks, total] = await Promise.all([
    Task.find(filter)
      .populate('assignedToUserId', 'name email role')
      .populate('companyId', 'companyName')
      .populate('leadId', 'status')
      .sort({ dueAt: 1, createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Task.countDocuments(filter),
  ])

  const tasks = rawTasks.map((task) => serializeTask(task, now))

  return sendSuccess(res, {
    data: { tasks },
    meta: { page, limit, total, totalPages: Math.ceil(total / limit) || 1 },
  })
})

export const createTask = asyncHandler(async (req, res) => {
  const title = assertRequiredString(req.body.title, 'Task title')
  const dueAt = new Date(req.body.dueAt)
  if (!req.body.dueAt || Number.isNaN(dueAt.getTime())) {
    throw new AppError('Valid task dueAt date is required.', 400)
  }

  const status = req.body.status || 'Pending'
  if (!TASK_STORED_STATUSES.includes(status)) {
    throw new AppError(
      `Invalid task status. Stored statuses must be one of: ${TASK_STORED_STATUSES.join(', ')}. (Overdue is derived from dueAt.)`,
      400,
    )
  }

  const assigneeId = req.user.role === ROLES.SALES_REPRESENTATIVE
    ? req.user._id
    : (req.body.assignedToUserId || req.user._id)

  const refs = await validateTaskAssociations({
    assignedToUserId: assigneeId,
    companyId: req.body.companyId,
    leadId: req.body.leadId,
  })

  const task = await Task.create({
    title,
    assignedToUserId: refs.assignedToUserId,
    companyId: refs.companyId,
    leadId: refs.leadId,
    dueAt,
    status,
    completedAt: status === 'Completed' ? new Date() : null,
    createdByUserId: req.user._id,
  })

  await notifyIfTaskDueSoon(task)

  const populated = await Task.findById(task._id)
    .populate('assignedToUserId', 'name email role')
    .populate('companyId', 'companyName')
    .populate('leadId', 'status')

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Task created successfully.',
    data: { task: serializeTask(populated) },
  })
})

export const updateTask = asyncHandler(async (req, res) => {
  const taskId = assertValidObjectId(req.params.id, 'task ID')
  const task = await Task.findById(taskId)
  if (!task) {
    throw new AppError('Task not found.', 404)
  }

  if (
    req.user.role === ROLES.SALES_REPRESENTATIVE
    && String(task.assignedToUserId) !== String(req.user._id)
  ) {
    throw new AppError('You can only update tasks assigned to you.', 403)
  }

  if (req.body.title !== undefined) {
    task.title = assertRequiredString(req.body.title, 'Task title')
  }

  if (req.body.dueAt !== undefined) {
    const dueAt = new Date(req.body.dueAt)
    if (Number.isNaN(dueAt.getTime())) {
      throw new AppError('Invalid dueAt date.', 400)
    }
    task.dueAt = dueAt
  }

  if (req.body.status !== undefined) {
    if (!TASK_STORED_STATUSES.includes(req.body.status)) {
      throw new AppError(
        `Invalid task status. Stored statuses must be one of: ${TASK_STORED_STATUSES.join(', ')}.`,
        400,
      )
    }
    task.status = req.body.status
    task.completedAt = req.body.status === 'Completed' ? (task.completedAt || new Date()) : null
  }

  if (req.body.assignedToUserId !== undefined) {
    if (req.user.role === ROLES.SALES_REPRESENTATIVE && String(req.body.assignedToUserId) !== String(req.user._id)) {
      throw new AppError('Sales Representatives cannot reassign tasks to other users.', 403)
    }
    const refs = await validateTaskAssociations({
      assignedToUserId: req.body.assignedToUserId,
      companyId: task.companyId,
      leadId: task.leadId,
    })
    task.assignedToUserId = refs.assignedToUserId
  }

  await task.save()
  await notifyIfTaskDueSoon(task)

  const populated = await Task.findById(task._id)
    .populate('assignedToUserId', 'name email role')
    .populate('companyId', 'companyName')
    .populate('leadId', 'status')

  return sendSuccess(res, {
    message: 'Task updated successfully.',
    data: { task: serializeTask(populated) },
  })
})

export const deleteTask = asyncHandler(async (req, res) => {
  const taskId = assertValidObjectId(req.params.id, 'task ID')
  const task = await Task.findById(taskId)
  if (!task) {
    throw new AppError('Task not found.', 404)
  }

  if (
    req.user.role === ROLES.SALES_REPRESENTATIVE
    && String(task.createdByUserId) !== String(req.user._id)
    && String(task.assignedToUserId) !== String(req.user._id)
  ) {
    throw new AppError('You do not have permission to delete this task.', 403)
  }

  await Task.findByIdAndDelete(taskId)
  return sendSuccess(res, { message: 'Task deleted successfully.' })
})

