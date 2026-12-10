import mongoose from 'mongoose'
import { ROLES, ROLE_VALUES } from '../constants/enums.js'
import { Company } from '../models/Company.js'
import { Contact } from '../models/Contact.js'
import { Lead } from '../models/Lead.js'
import { Task } from '../models/Task.js'
import { User } from '../models/User.js'
import { AppError } from '../utils/errors.js'

const VALID_ROLES = new Set(ROLE_VALUES)
export const DENY_ALL_FILTER = Object.freeze({ _id: { $in: [] } })

function isValidUserContext(user) {
  return Boolean(
    user
    && user._id
    && mongoose.isValidObjectId(user._id)
    && typeof user.role === 'string'
    && VALID_ROLES.has(user.role),
  )
}

function resolveObjectIdOrThrow(idOrDoc, label = 'ID') {
  const rawId = idOrDoc && typeof idOrDoc === 'object' && idOrDoc._id ? idOrDoc._id : idOrDoc
  if (!rawId || !mongoose.isValidObjectId(rawId)) {
    throw new AppError(`Invalid ${label}.`, 400)
  }
  return rawId
}

/**
 * Returns ObjectIds of Sales Representatives directly reporting to `managerUser` via `User.managerId`.
 */
export async function getSalesManagerTeamRepIds(managerUser, { activeOnly = false } = {}) {
  if (!isValidUserContext(managerUser) || managerUser.role !== ROLES.SALES_MANAGER) {
    return []
  }

  const query = {
    role: ROLES.SALES_REPRESENTATIVE,
    managerId: managerUser._id,
  }
  if (activeOnly) {
    query.isActive = true
  }

  const reps = await User.find(query).select('_id').lean()
  return reps.map((rep) => rep._id)
}

/**
 * Builds a MongoDB query filter for Users visible to `user`.
 * Denies by default when user identity or role is missing/invalid.
 */
export function getUserScopeFilter(user) {
  if (!isValidUserContext(user)) return DENY_ALL_FILTER
  if (user.role === ROLES.ADMIN) return {}
  if (user.role === ROLES.SALES_MANAGER) {
    return {
      role: ROLES.SALES_REPRESENTATIVE,
      managerId: user._id,
    }
  }
  return DENY_ALL_FILTER
}

/**
 * Builds a MongoDB query filter for Companies visible to `user`.
 * Sales Manager is scoped strictly to companies assigned to their `managerId` team reps
 * (excludes unassigned `assignedSalesRepId: null` companies).
 */
export async function getCompanyScopeFilter(user) {
  if (!isValidUserContext(user)) return DENY_ALL_FILTER
  if (user.role === ROLES.ADMIN) return {}

  if (user.role === ROLES.SALES_MANAGER) {
    const teamRepIds = await getSalesManagerTeamRepIds(user)
    if (teamRepIds.length === 0) return DENY_ALL_FILTER
    return { assignedSalesRepId: { $in: teamRepIds } }
  }

  if (user.role === ROLES.SALES_REPRESENTATIVE) {
    return { assignedSalesRepId: user._id }
  }

  return DENY_ALL_FILTER
}

/**
 * Builds a MongoDB query filter for Leads visible to `user`.
 * Sales Manager is scoped strictly to leads assigned to their `managerId` team reps
 * (excludes unassigned `assignedToUserId: null` leads).
 */
export async function getLeadScopeFilter(user) {
  if (!isValidUserContext(user)) return DENY_ALL_FILTER
  if (user.role === ROLES.ADMIN) return {}

  if (user.role === ROLES.SALES_MANAGER) {
    const teamRepIds = await getSalesManagerTeamRepIds(user)
    if (teamRepIds.length === 0) return DENY_ALL_FILTER
    return { assignedToUserId: { $in: teamRepIds } }
  }

  if (user.role === ROLES.SALES_REPRESENTATIVE) {
    return { assignedToUserId: user._id }
  }

  return DENY_ALL_FILTER
}

/**
 * Builds a MongoDB query filter for Tasks visible to `user`.
 * Sales Manager includes tasks assigned to their team reps or directly to the manager.
 */
export async function getTaskScopeFilter(user) {
  if (!isValidUserContext(user)) return DENY_ALL_FILTER
  if (user.role === ROLES.ADMIN) return {}

  if (user.role === ROLES.SALES_MANAGER) {
    const teamRepIds = await getSalesManagerTeamRepIds(user)
    return { assignedToUserId: { $in: [...teamRepIds, user._id] } }
  }

  if (user.role === ROLES.SALES_REPRESENTATIVE) {
    return { assignedToUserId: user._id }
  }

  return DENY_ALL_FILTER
}

async function getScopedCompanyIds(user) {
  const companyFilter = await getCompanyScopeFilter(user)
  if (companyFilter === DENY_ALL_FILTER) return null

  const scopedCompanies = await Company.find(companyFilter).select('_id').lean()
  return scopedCompanies.map((company) => company._id)
}

/**
 * Builds a MongoDB query filter for Contacts visible to `user`.
 * Scoped through accessible Companies (Admin: all, Sales Manager: team companies, Sales Rep: assigned companies).
 */
export async function getContactScopeFilter(user) {
  if (!isValidUserContext(user)) return DENY_ALL_FILTER
  if (user.role === ROLES.ADMIN) return {}

  const companyIds = await getScopedCompanyIds(user)
  if (!companyIds || companyIds.length === 0) return DENY_ALL_FILTER

  return { companyId: { $in: companyIds } }
}

/**
 * Builds a MongoDB query filter for Activities visible to `user`.
 * Only Admin may view visitor-only (`companyId: null`) activities.
 */
export async function getActivityScopeFilter(user) {
  if (!isValidUserContext(user)) return DENY_ALL_FILTER
  if (user.role === ROLES.ADMIN) return {}

  const companyIds = await getScopedCompanyIds(user)
  if (!companyIds || companyIds.length === 0) return DENY_ALL_FILTER

  return { companyId: { $in: companyIds } }
}

/**
 * Verifies that `repId` exists and is a Sales Representative managed by `actorUser` (or any valid rep for Admin).
 * Distinguishes 400 (invalid ID), 404 (not found), and 403 (forbidden/out of team).
 */
export async function assertManagedRepresentative(repId, actorUser, { requireActive = false } = {}) {
  if (!isValidUserContext(actorUser)) {
    throw new AppError('Authentication required.', 401)
  }

  const targetId = resolveObjectIdOrThrow(repId, 'representative ID')
  const rep = await User.findById(targetId).select('name email role isActive managerId')
  if (!rep) {
    throw new AppError('User not found.', 404)
  }

  if (actorUser.role === ROLES.ADMIN) {
    if (rep.role !== ROLES.SALES_REPRESENTATIVE) {
      throw new AppError('Referenced user must be a Sales Representative.', 400)
    }
    if (requireActive && !rep.isActive) {
      throw new AppError('Referenced Sales Representative must be active.', 400)
    }
    return rep
  }

  if (actorUser.role === ROLES.SALES_MANAGER) {
    if (rep.role !== ROLES.SALES_REPRESENTATIVE || String(rep.managerId) !== String(actorUser._id)) {
      throw new AppError('You can only manage Sales Representatives in your team.', 403)
    }
    if (requireActive && !rep.isActive) {
      throw new AppError('Referenced Sales Representative must be active.', 400)
    }
    return rep
  }

  throw new AppError('You do not have permission to perform this action.', 403)
}

/**
 * Verifies that `companyOrId` exists (404 if missing) and is accessible to `actorUser` (403 if denied).
 */
export async function assertCompanyAccess(companyOrId, actorUser) {
  if (!isValidUserContext(actorUser)) {
    throw new AppError('Authentication required.', 401)
  }

  const companyId = resolveObjectIdOrThrow(companyOrId, 'company ID')
  const company = await Company.findById(companyId)
  if (!company) {
    throw new AppError('Company not found.', 404)
  }

  if (actorUser.role === ROLES.ADMIN) {
    return company
  }

  const assignedRepId = company.assignedSalesRepId?._id || company.assignedSalesRepId
  if (!assignedRepId) {
    throw new AppError('You do not have access to this company.', 403)
  }

  if (actorUser.role === ROLES.SALES_REPRESENTATIVE) {
    if (String(assignedRepId) !== String(actorUser._id)) {
      throw new AppError('You do not have access to this company.', 403)
    }
    return company
  }

  if (actorUser.role === ROLES.SALES_MANAGER) {
    const repInTeam = await User.exists({
      _id: assignedRepId,
      role: ROLES.SALES_REPRESENTATIVE,
      managerId: actorUser._id,
    })
    if (!repInTeam) {
      throw new AppError('You do not have access to this company.', 403)
    }
    return company
  }

  throw new AppError('You do not have access to this company.', 403)
}

/**
 * Verifies that `contactOrId` exists (404 if missing) and belongs to a company accessible to `actorUser` (403 if denied).
 */
export async function assertContactAccess(contactOrId, actorUser) {
  if (!isValidUserContext(actorUser)) {
    throw new AppError('Authentication required.', 401)
  }

  const contactId = resolveObjectIdOrThrow(contactOrId, 'contact ID')
  const contact = await Contact.findById(contactId)
  if (!contact) {
    throw new AppError('Contact not found.', 404)
  }

  if (actorUser.role === ROLES.ADMIN) {
    return contact
  }

  await assertCompanyAccess(contact.companyId, actorUser)
  return contact
}

/**
 * Verifies that `leadOrId` exists (404 if missing) and is accessible to `actorUser` (403 if denied).
 */
export async function assertLeadAccess(leadOrId, actorUser) {
  if (!isValidUserContext(actorUser)) {
    throw new AppError('Authentication required.', 401)
  }

  const leadId = resolveObjectIdOrThrow(leadOrId, 'lead ID')
  const lead = await Lead.findById(leadId)
  if (!lead) {
    throw new AppError('Lead not found.', 404)
  }

  if (actorUser.role === ROLES.ADMIN) {
    return lead
  }

  const assigneeId = lead.assignedToUserId?._id || lead.assignedToUserId
  if (!assigneeId) {
    throw new AppError('You do not have access to this lead.', 403)
  }

  if (actorUser.role === ROLES.SALES_REPRESENTATIVE) {
    if (String(assigneeId) !== String(actorUser._id)) {
      throw new AppError('You do not have access to this lead.', 403)
    }
    return lead
  }

  if (actorUser.role === ROLES.SALES_MANAGER) {
    const repInTeam = await User.exists({
      _id: assigneeId,
      role: ROLES.SALES_REPRESENTATIVE,
      managerId: actorUser._id,
    })
    if (!repInTeam) {
      throw new AppError('You do not have access to this lead.', 403)
    }
    return lead
  }

  throw new AppError('You do not have access to this lead.', 403)
}

/**
 * Verifies that `taskOrId` exists (404 if missing) and is accessible to `actorUser` (403 if denied).
 * When `requireCreatorForRepDelete` is true, Sales Representatives may only delete tasks they created.
 */
export async function assertTaskAccess(taskOrId, actorUser, { requireCreatorForRepDelete = false } = {}) {
  if (!isValidUserContext(actorUser)) {
    throw new AppError('Authentication required.', 401)
  }

  const taskId = resolveObjectIdOrThrow(taskOrId, 'task ID')
  const task = await Task.findById(taskId)
  if (!task) {
    throw new AppError('Task not found.', 404)
  }

  if (actorUser.role === ROLES.ADMIN) {
    return task
  }

  const assigneeId = task.assignedToUserId?._id || task.assignedToUserId
  if (!assigneeId) {
    throw new AppError('You do not have access to this task.', 403)
  }

  if (actorUser.role === ROLES.SALES_REPRESENTATIVE) {
    if (String(assigneeId) !== String(actorUser._id)) {
      throw new AppError('You do not have access to this task.', 403)
    }
    if (requireCreatorForRepDelete && String(task.createdByUserId) !== String(actorUser._id)) {
      throw new AppError('Sales Representatives can only delete tasks they created.', 403)
    }
    return task
  }

  if (actorUser.role === ROLES.SALES_MANAGER) {
    if (String(assigneeId) === String(actorUser._id)) {
      return task
    }
    const repInTeam = await User.exists({
      _id: assigneeId,
      role: ROLES.SALES_REPRESENTATIVE,
      managerId: actorUser._id,
    })
    if (!repInTeam) {
      throw new AppError('You do not have access to this task.', 403)
    }
    return task
  }

  throw new AppError('You do not have access to this task.', 403)
}
