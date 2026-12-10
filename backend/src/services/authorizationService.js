import { ROLES } from '../constants/enums.js'
import { Company } from '../models/Company.js'
import { User } from '../models/User.js'
import { AppError } from '../utils/errors.js'

export const PERMISSIONS = Object.freeze({
  USERS_LIST: 'users:list',
  USERS_CREATE: 'users:create',
  USERS_UPDATE: 'users:update',
  USERS_DEACTIVATE: 'users:deactivate',

  COMPANIES_LIST: 'companies:list',
  COMPANIES_READ_DETAILS: 'companies:read_details',
  COMPANIES_CREATE: 'companies:create',
  COMPANIES_UPDATE: 'companies:update',
  COMPANIES_DELETE: 'companies:delete',

  CONTACTS_READ: 'contacts:read',
  CONTACTS_WRITE: 'contacts:write',
  CONTACTS_DELETE: 'contacts:delete',

  LEADS_READ: 'leads:read',
  LEADS_WRITE: 'leads:write',
  LEADS_ASSIGN: 'leads:assign',

  ACTIVITIES_READ: 'activities:read',
  ACTIVITIES_RECORD: 'activities:record',
  ACTIVITIES_ASSOCIATE_VISITOR: 'activities:associate_visitor',

  CAMPAIGNS_READ: 'campaigns:read',
  CAMPAIGNS_MANAGE: 'campaigns:manage',

  TASKS_READ: 'tasks:read',
  TASKS_WRITE: 'tasks:write',
  TASKS_ASSIGN: 'tasks:assign',

  ANALYTICS_DASHBOARD: 'analytics:dashboard',
})

const ROLE_PERMISSIONS = Object.freeze({
  [ROLES.ADMIN]: new Set(Object.values(PERMISSIONS)),
  [ROLES.SALES_MANAGER]: new Set([
    PERMISSIONS.USERS_LIST,
    PERMISSIONS.USERS_UPDATE,
    PERMISSIONS.COMPANIES_LIST,
    PERMISSIONS.COMPANIES_READ_DETAILS,
    PERMISSIONS.COMPANIES_CREATE,
    PERMISSIONS.COMPANIES_UPDATE,
    PERMISSIONS.CONTACTS_READ,
    PERMISSIONS.CONTACTS_WRITE,
    PERMISSIONS.LEADS_READ,
    PERMISSIONS.LEADS_WRITE,
    PERMISSIONS.LEADS_ASSIGN,
    PERMISSIONS.ACTIVITIES_READ,
    PERMISSIONS.ACTIVITIES_RECORD,
    PERMISSIONS.TASKS_READ,
    PERMISSIONS.TASKS_WRITE,
    PERMISSIONS.TASKS_ASSIGN,
    PERMISSIONS.ANALYTICS_DASHBOARD,
  ]),
  [ROLES.SALES_REPRESENTATIVE]: new Set([
    PERMISSIONS.COMPANIES_LIST,
    PERMISSIONS.COMPANIES_READ_DETAILS,
    PERMISSIONS.CONTACTS_READ,
    PERMISSIONS.CONTACTS_WRITE,
    PERMISSIONS.LEADS_READ,
    PERMISSIONS.LEADS_WRITE,
    PERMISSIONS.ACTIVITIES_READ,
    PERMISSIONS.ACTIVITIES_RECORD,
    PERMISSIONS.TASKS_READ,
    PERMISSIONS.TASKS_WRITE,
    PERMISSIONS.ANALYTICS_DASHBOARD,
  ]),
  [ROLES.MARKETING_MANAGER]: new Set([
    PERMISSIONS.COMPANIES_LIST,
    PERMISSIONS.CAMPAIGNS_READ,
    PERMISSIONS.CAMPAIGNS_MANAGE,
    PERMISSIONS.ANALYTICS_DASHBOARD,
  ]),
})

export function hasPermission(role, permission) {
  return ROLE_PERMISSIONS[role]?.has(permission) ?? false
}

export function assertPermission(user, permission, message = 'You do not have permission to perform this action.') {
  if (!user) {
    throw new AppError('Authentication required.', 401)
  }
  if (!hasPermission(user.role, permission)) {
    throw new AppError(message, 403)
  }
}

export function requirePermission(permission, message) {
  return (req, _res, next) => {
    try {
      assertPermission(req.user, permission, message)
      return next()
    } catch (err) {
      return next(err)
    }
  }
}

export async function getSalesManagerTeamContext(managerId) {
  const teamReps = await User.find({
    role: ROLES.SALES_REPRESENTATIVE,
    managerId,
  })
    .select('_id isActive')
    .lean()

  const teamRepIds = teamReps.map((rep) => rep._id)
  const teamRepIdSet = new Set(teamRepIds.map((id) => String(id)))

  const teamCompanies = teamRepIds.length > 0
    ? await Company.find({ assignedSalesRepId: { $in: teamRepIds } }).select('_id').lean()
    : []

  const teamCompanyIds = teamCompanies.map((company) => company._id)
  const teamCompanyIdSet = new Set(teamCompanyIds.map((id) => String(id)))

  return {
    teamRepIds,
    teamRepIdSet,
    teamCompanyIds,
    teamCompanyIdSet,
  }
}

export async function getSalesRepCompanyContext(repId) {
  const companies = await Company.find({ assignedSalesRepId: repId }).select('_id').lean()
  const companyIds = companies.map((company) => company._id)
  const companyIdSet = new Set(companyIds.map((id) => String(id)))
  return { companyIds, companyIdSet }
}

export function isRepInManagerTeam(repId, teamContext) {
  return Boolean(repId && teamContext?.teamRepIdSet.has(String(repId)))
}

export function isCompanyInScope(company, user, scopeContext) {
  if (!company || !user) return false
  if (user.role === ROLES.ADMIN || user.role === ROLES.MARKETING_MANAGER) return true
  const repId = company.assignedSalesRepId?._id || company.assignedSalesRepId
  if (user.role === ROLES.SALES_REPRESENTATIVE) {
    return Boolean(repId && String(repId) === String(user._id))
  }
  if (user.role === ROLES.SALES_MANAGER) {
    return isRepInManagerTeam(repId, scopeContext)
  }
  return false
}

export function assertCompanyAccess(company, user, scopeContext, message = 'You do not have access to this company.') {
  if (!isCompanyInScope(company, user, scopeContext)) {
    throw new AppError(message, 403)
  }
}

export function assertLeadAccess(lead, user, scopeContext, message = 'You do not have access to this lead.') {
  if (!lead || !user) {
    throw new AppError(message, 403)
  }
  if (user.role === ROLES.ADMIN) return

  const assigneeId = lead.assignedToUserId?._id || lead.assignedToUserId

  if (user.role === ROLES.SALES_REPRESENTATIVE) {
    if (!assigneeId || String(assigneeId) !== String(user._id)) {
      throw new AppError(message, 403)
    }
    return
  }

  if (user.role === ROLES.SALES_MANAGER) {
    const inAssignedReps = Boolean(assigneeId && scopeContext?.teamRepIdSet.has(String(assigneeId)))
    if (!inAssignedReps) {
      throw new AppError(message, 403)
    }
    return
  }

  throw new AppError(message, 403)
}

export function assertTaskAccess(
  task,
  user,
  scopeContext,
  message = 'You do not have access to this task.',
  { requireCreatorForRepDelete = false } = {},
) {
  if (!task || !user) {
    throw new AppError(message, 403)
  }
  if (user.role === ROLES.ADMIN) return

  const assigneeId = task.assignedToUserId?._id || task.assignedToUserId

  if (user.role === ROLES.SALES_REPRESENTATIVE) {
    if (!assigneeId || String(assigneeId) !== String(user._id)) {
      throw new AppError(message, 403)
    }
    if (requireCreatorForRepDelete && String(task.createdByUserId) !== String(user._id)) {
      throw new AppError('Sales Representatives can only delete tasks they created.', 403)
    }
    return
  }

  if (user.role === ROLES.SALES_MANAGER) {
    const isSelf = Boolean(assigneeId && String(assigneeId) === String(user._id))
    const isTeamRep = Boolean(assigneeId && scopeContext?.teamRepIdSet.has(String(assigneeId)))
    if (!isSelf && !isTeamRep) {
      throw new AppError(message, 403)
    }
    return
  }

  throw new AppError(message, 403)
}

export function assertNotificationOwner(notification, user) {
  if (!notification || !user || String(notification.userId) !== String(user._id)) {
    throw new AppError('You cannot modify another user’s notification.', 403)
  }
}
