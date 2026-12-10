import { COMPANY_SIZES, COMPANY_STATUSES, INTENT_CLASSIFICATION_VALUES, ROLES } from '../constants/enums.js'
import { Activity } from '../models/Activity.js'
import { CampaignAccount } from '../models/CampaignAccount.js'
import { Company } from '../models/Company.js'
import { Contact } from '../models/Contact.js'
import { Lead } from '../models/Lead.js'
import { Task } from '../models/Task.js'
import {
  assertCompanyAccess,
  assertManagedRepresentative,
  getCompanyScopeFilter,
  getLeadScopeFilter,
  getTaskScopeFilter,
} from '../services/scopeService.js'
import { getCompanyIntentSummary } from '../services/intentService.js'
import { serializeTask } from '../services/taskService.js'
import { AppError, asyncHandler } from '../utils/errors.js'
import { sendSuccess } from '../utils/apiResponse.js'
import {
  assertRequiredString,
  assertValidObjectId,
  escapeRegex,
  parseOptionalString,
  parsePagination,
  validateOptionalUrl,
} from '../validators/common.js'

const MARKETING_AUDIENCE_FIELDS = '_id companyName industry location companySize intentScore intentClassification'

async function validateAssignedSalesRep(repId, actor) {
  if (!repId) {
    if (actor?.role === ROLES.SALES_MANAGER) {
      throw new AppError('Sales Managers must assign companies to a Sales Representative on their team.', 403)
    }
    return null
  }
  const rep = await assertManagedRepresentative(repId, actor, { requireActive: true })
  return rep._id
}

export const listCompanies = asyncHandler(async (req, res) => {
  if (
    ![
      ROLES.ADMIN,
      ROLES.SALES_MANAGER,
      ROLES.SALES_REPRESENTATIVE,
      ROLES.MARKETING_MANAGER,
    ].includes(req.user?.role)
  ) {
    throw new AppError('You do not have permission to view companies.', 403)
  }

  const isMarketingManager = req.user.role === ROLES.MARKETING_MANAGER
  const conditions = []

  if (!isMarketingManager) {
    conditions.push(await getCompanyScopeFilter(req.user))
  }

  if (typeof req.query.search === 'string' && req.query.search.trim()) {
    conditions.push({ companyName: new RegExp(escapeRegex(req.query.search.trim()), 'i') })
  }
  if (typeof req.query.industry === 'string' && req.query.industry.trim()) {
    conditions.push({ industry: req.query.industry.trim() })
  }
  if (typeof req.query.location === 'string' && req.query.location.trim()) {
    conditions.push({ location: new RegExp(escapeRegex(req.query.location.trim()), 'i') })
  }
  if (typeof req.query.companySize === 'string' && COMPANY_SIZES.includes(req.query.companySize)) {
    conditions.push({ companySize: req.query.companySize })
  }
  if (!isMarketingManager && typeof req.query.status === 'string' && COMPANY_STATUSES.includes(req.query.status)) {
    conditions.push({ status: req.query.status })
  }
  if (typeof req.query.intentClassification === 'string' && INTENT_CLASSIFICATION_VALUES.includes(req.query.intentClassification)) {
    conditions.push({ intentClassification: req.query.intentClassification })
  }

  const filter = conditions.length === 0
    ? {}
    : conditions.length === 1
      ? conditions[0]
      : { $and: conditions }

  const sortOrder = req.query.sortOrder === 'asc' ? 1 : -1
  const sortMap = isMarketingManager
    ? {
        intentScore: { intentScore: sortOrder, createdAt: -1 },
        createdAt: { createdAt: sortOrder },
      }
    : {
        intentScore: { intentScore: sortOrder, createdAt: -1 },
        annualRevenue: { annualRevenue: sortOrder, createdAt: -1 },
        createdAt: { createdAt: sortOrder },
      }
  const sort = sortMap[req.query.sortBy] || { createdAt: -1 }

  const { page, limit, skip } = parsePagination(req.query)

  const companyQuery = Company.find(filter)
  if (isMarketingManager) {
    // Owner-Approved Decision 2: Marketing Manager receives only minimum company metadata for campaign selection
    companyQuery.select(MARKETING_AUDIENCE_FIELDS)
  } else {
    companyQuery.populate('assignedSalesRepId', 'name email')
  }

  const [companies, total] = await Promise.all([
    companyQuery
      .sort(sort)
      .skip(skip)
      .limit(limit)
      .lean(),
    Company.countDocuments(filter),
  ])

  return sendSuccess(res, {
    data: { companies },
    meta: { page, limit, total, totalPages: Math.ceil(total / limit) || 1 },
  })
})

export const createCompany = asyncHandler(async (req, res) => {
  if (![ROLES.ADMIN, ROLES.SALES_MANAGER].includes(req.user?.role)) {
    throw new AppError('You do not have permission to create companies.', 403)
  }

  const companyName = assertRequiredString(req.body.companyName, 'Company name')
  const normalizedCompanyName = companyName.toLowerCase()

  const duplicate = await Company.findOne({ normalizedCompanyName }).select('_id')
  if (duplicate) {
    throw new AppError('A company with this name already exists.', 409)
  }

  const website = validateOptionalUrl(req.body.website, 'Website')
  const industry = parseOptionalString(req.body.industry)
  const location = parseOptionalString(req.body.location)
  const description = parseOptionalString(req.body.description)

  const companySize = req.body.companySize ? req.body.companySize : undefined
  if (companySize && !COMPANY_SIZES.includes(companySize)) {
    throw new AppError(`Invalid company size. Allowed values: ${COMPANY_SIZES.join(', ')}.`, 400)
  }

  const status = req.body.status || 'Prospect'
  if (!COMPANY_STATUSES.includes(status)) {
    throw new AppError(`Invalid company status. Allowed values: ${COMPANY_STATUSES.join(', ')}.`, 400)
  }

  let employeeCount
  if (req.body.employeeCount !== undefined && req.body.employeeCount !== null && req.body.employeeCount !== '') {
    employeeCount = Number(req.body.employeeCount)
    if (!Number.isInteger(employeeCount) || employeeCount < 0) {
      throw new AppError('Employee count must be a non-negative integer.', 400)
    }
  }

  let annualRevenue
  if (req.body.annualRevenue !== undefined && req.body.annualRevenue !== null && req.body.annualRevenue !== '') {
    annualRevenue = Number(req.body.annualRevenue)
    if (!Number.isFinite(annualRevenue) || annualRevenue < 0) {
      throw new AppError('Annual revenue must be a non-negative number.', 400)
    }
  }

  const assignedSalesRepId = await validateAssignedSalesRep(req.body.assignedSalesRepId, req.user)

  const company = await Company.create({
    companyName,
    normalizedCompanyName,
    website,
    industry,
    location,
    employeeCount,
    annualRevenue,
    companySize,
    status,
    assignedSalesRepId,
    description,
  })

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Company created successfully.',
    data: { company: company.toJSON() },
  })
})

export const getCompanyDetails = asyncHandler(async (req, res) => {
  if (![ROLES.ADMIN, ROLES.SALES_MANAGER, ROLES.SALES_REPRESENTATIVE].includes(req.user?.role)) {
    throw new AppError('You do not have permission to view company CRM details.', 403)
  }

  const companyId = assertValidObjectId(req.params.id, 'company ID')
  await assertCompanyAccess(companyId, req.user)

  const company = await Company.findById(companyId)
    .populate('assignedSalesRepId', 'name email')
    .lean()

  if (!company) {
    throw new AppError('Company not found.', 404)
  }

  const [leadScopeFilter, taskScopeFilter] = await Promise.all([
    getLeadScopeFilter(req.user),
    getTaskScopeFilter(req.user),
  ])

  const leadFilter = { $and: [{ companyId }, leadScopeFilter] }
  const taskFilter = { $and: [{ companyId }, taskScopeFilter] }

  const [contacts, leads, activities, intentSummary, rawTasks] = await Promise.all([
    Contact.find({ companyId }).sort({ lastName: 1, firstName: 1 }).lean(),
    Lead.find(leadFilter)
      .populate('contactId', 'firstName lastName email')
      .populate('assignedToUserId', 'name email')
      .sort({ updatedAt: -1 })
      .lean(),
    Activity.find({ companyId }).sort({ occurredAt: -1 }).limit(50).lean(),
    getCompanyIntentSummary(companyId),
    Task.find(taskFilter)
      .populate('assignedToUserId', 'name email')
      .sort({ dueAt: 1 })
      .lean(),
  ])

  const tasks = rawTasks.map((task) => serializeTask(task))

  return sendSuccess(res, {
    data: {
      company,
      contacts,
      leads,
      activities,
      intentSummary,
      tasks,
    },
  })
})

export const updateCompany = asyncHandler(async (req, res) => {
  if (![ROLES.ADMIN, ROLES.SALES_MANAGER].includes(req.user?.role)) {
    throw new AppError('You do not have permission to update companies.', 403)
  }

  const companyId = assertValidObjectId(req.params.id, 'company ID')
  const company = await assertCompanyAccess(companyId, req.user)

  if (req.body.companyName !== undefined) {
    const companyName = assertRequiredString(req.body.companyName, 'Company name')
    const normalized = companyName.toLowerCase()
    const duplicate = await Company.findOne({ normalizedCompanyName: normalized, _id: { $ne: companyId } }).select('_id')
    if (duplicate) {
      throw new AppError('Another company with this name already exists.', 409)
    }
    company.companyName = companyName
    company.normalizedCompanyName = normalized
  }

  if (req.body.website !== undefined) company.website = validateOptionalUrl(req.body.website, 'Website')
  if (req.body.industry !== undefined) company.industry = parseOptionalString(req.body.industry)
  if (req.body.location !== undefined) company.location = parseOptionalString(req.body.location)
  if (req.body.description !== undefined) company.description = parseOptionalString(req.body.description)

  if (req.body.companySize !== undefined) {
    if (req.body.companySize && !COMPANY_SIZES.includes(req.body.companySize)) {
      throw new AppError('Invalid company size.', 400)
    }
    company.companySize = req.body.companySize || undefined
  }

  if (req.body.status !== undefined) {
    if (!COMPANY_STATUSES.includes(req.body.status)) {
      throw new AppError('Invalid company status.', 400)
    }
    company.status = req.body.status
  }

  if (req.body.employeeCount !== undefined) {
    if (req.body.employeeCount === null || req.body.employeeCount === '') {
      company.employeeCount = undefined
    } else {
      const count = Number(req.body.employeeCount)
      if (!Number.isInteger(count) || count < 0) {
        throw new AppError('Employee count must be a non-negative integer.', 400)
      }
      company.employeeCount = count
    }
  }

  if (req.body.annualRevenue !== undefined) {
    if (req.body.annualRevenue === null || req.body.annualRevenue === '') {
      company.annualRevenue = undefined
    } else {
      const revenue = Number(req.body.annualRevenue)
      if (!Number.isFinite(revenue) || revenue < 0) {
        throw new AppError('Annual revenue must be a non-negative number.', 400)
      }
      company.annualRevenue = revenue
    }
  }

  if (req.body.assignedSalesRepId !== undefined) {
    company.assignedSalesRepId = await validateAssignedSalesRep(req.body.assignedSalesRepId, req.user)
  }

  await company.save()
  return sendSuccess(res, {
    message: 'Company updated successfully.',
    data: { company: company.toJSON() },
  })
})

export const deleteCompany = asyncHandler(async (req, res) => {
  if (req.user?.role !== ROLES.ADMIN) {
    throw new AppError('Only Admins can delete companies.', 403)
  }

  const companyId = assertValidObjectId(req.params.id, 'company ID')
  const company = await Company.findById(companyId)
  if (!company) {
    throw new AppError('Company not found.', 404)
  }

  const [contactCount, leadCount, campaignAccountCount] = await Promise.all([
    Contact.countDocuments({ companyId }),
    Lead.countDocuments({ companyId }),
    CampaignAccount.countDocuments({ companyId }),
  ])

  if (contactCount > 0 || leadCount > 0 || campaignAccountCount > 0) {
    throw new AppError(
      'Cannot delete a company that has linked contacts, leads, or campaign memberships. Set status to Inactive instead.',
      409,
    )
  }

  await Activity.deleteMany({ companyId })
  await Task.deleteMany({ companyId })
  await Company.findByIdAndDelete(companyId)

  return sendSuccess(res, { message: 'Company deleted successfully.' })
})

