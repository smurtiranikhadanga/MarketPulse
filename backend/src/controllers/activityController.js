import { ACTIVITY_EVENT_TYPES, ACTIVITY_EVENT_TYPE_VALUES, ROLES } from '../constants/enums.js'
import { Activity } from '../models/Activity.js'
import { Company } from '../models/Company.js'
import { Lead } from '../models/Lead.js'
import {
  PERMISSIONS,
  assertCompanyAccess,
  assertPermission,
  getSalesManagerTeamContext,
  getSalesRepCompanyContext,
} from '../services/authorizationService.js'
import { recordActivity } from '../services/activityService.js'
import { recalculateCompanyIntent } from '../services/intentService.js'
import { AppError, asyncHandler } from '../utils/errors.js'
import { sendSuccess } from '../utils/apiResponse.js'
import { assertRequiredString, assertValidObjectId, escapeRegex, parsePagination } from '../validators/common.js'

async function getScopeContextForUser(user) {
  if (user.role === ROLES.SALES_MANAGER) {
    return getSalesManagerTeamContext(user._id)
  }
  if (user.role === ROLES.SALES_REPRESENTATIVE) {
    return getSalesRepCompanyContext(user._id)
  }
  return null
}

export const recordActivityHandler = asyncHandler(async (req, res) => {
  if (!req.isDemoTracker) {
    assertPermission(req.user, PERMISSIONS.ACTIVITIES_RECORD)
    if (req.body.companyId && req.user.role !== ROLES.ADMIN) {
      const companyId = assertValidObjectId(req.body.companyId, 'companyId')
      const company = await Company.findById(companyId).select('assignedSalesRepId')
      if (!company) {
        throw new AppError('Referenced company does not exist.', 404)
      }
      const scopeContext = await getScopeContextForUser(req.user)
      assertCompanyAccess(company, req.user, scopeContext, 'You do not have access to record activity for this company.')
    }
  }

  const result = await recordActivity(req.body)

  let leadCreated = null
  if (
    !result.deduplicated
    && req.body.createLead === true
    && result.activity.eventType === ACTIVITY_EVENT_TYPES.CONTACT_FORM_SUBMISSION
    && result.activity.companyId
  ) {
    const enquiryMessage = typeof req.body.metadata?.message === 'string' && req.body.metadata.message.trim()
      ? `ERP enquiry: ${req.body.metadata.message.trim()}`
      : 'Lead created from demonstration ERP contact enquiry.'

    const lead = await Lead.create({
      companyId: result.activity.companyId,
      campaignId: result.activity.campaignId || null,
      status: 'New',
      notes: req.user?._id
        ? [{ text: enquiryMessage, createdByUserId: req.user._id, createdAt: new Date() }]
        : [],
      createdByUserId: req.user?._id || null,
    })
    leadCreated = lead.toJSON()
  }

  return sendSuccess(res, {
    statusCode: result.deduplicated ? 200 : 201,
    message: result.deduplicated ? 'Duplicate event ignored.' : 'Activity recorded successfully.',
    data: {
      activity: result.activity.toJSON ? result.activity.toJSON() : result.activity,
      deduplicated: result.deduplicated,
      repeatWindowSuppressed: Boolean(result.repeatWindowSuppressed),
      intentSummary: result.intentSummary,
      leadCreated,
    },
  })
})

export const listActivities = asyncHandler(async (req, res) => {
  assertPermission(req.user, PERMISSIONS.ACTIVITIES_READ)

  const filter = {}
  const scopeContext = await getScopeContextForUser(req.user)

  if (req.user.role === ROLES.SALES_REPRESENTATIVE) {
    filter.companyId = { $in: scopeContext.companyIds }
  } else if (req.user.role === ROLES.SALES_MANAGER) {
    filter.companyId = { $in: scopeContext.teamCompanyIds }
  }

  if (req.query.companyId) {
    assertValidObjectId(req.query.companyId, 'companyId')
    if (req.user.role !== ROLES.ADMIN) {
      const company = await Company.findById(req.query.companyId).select('assignedSalesRepId')
      if (!company) {
        throw new AppError('Referenced company not found.', 404)
      }
      assertCompanyAccess(
        company,
        req.user,
        scopeContext,
        'You do not have access to activities for this company.',
      )
    }
    filter.companyId = req.query.companyId
  }

  if (typeof req.query.visitorId === 'string' && req.query.visitorId.trim()) {
    filter.visitorId = req.query.visitorId.trim()
  }

  if (req.query.eventType && ACTIVITY_EVENT_TYPE_VALUES.includes(req.query.eventType)) {
    filter.eventType = req.query.eventType
  }

  if (req.query.campaignId) {
    filter.campaignId = assertValidObjectId(req.query.campaignId, 'campaignId')
  }

  if (req.query.visitorOnly === 'true') {
    if (req.user.role !== ROLES.ADMIN) {
      throw new AppError('Only Admin users can view unassociated visitor activities.', 403)
    }
    filter.companyId = null
  }

  if (typeof req.query.search === 'string' && req.query.search.trim()) {
    const regex = new RegExp(escapeRegex(req.query.search.trim()), 'i')
    filter.$or = [{ visitedPage: regex }, { visitorId: regex }, { sessionId: regex }]
  }

  if (req.query.startDate || req.query.endDate) {
    filter.occurredAt = {}
    if (req.query.startDate) filter.occurredAt.$gte = new Date(req.query.startDate)
    if (req.query.endDate) filter.occurredAt.$lte = new Date(req.query.endDate)
  }

  const { page, limit, skip } = parsePagination(req.query, { defaultLimit: 25 })

  const [activities, total] = await Promise.all([
    Activity.find(filter)
      .populate('companyId', 'companyName intentScore intentClassification')
      .populate('campaignId', 'campaignName')
      .sort({ occurredAt: -1, createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Activity.countDocuments(filter),
  ])

  return sendSuccess(res, {
    data: { activities },
    meta: { page, limit, total, totalPages: Math.ceil(total / limit) || 1 },
  })
})

export const associateVisitorWithCompany = asyncHandler(async (req, res) => {
  assertPermission(req.user, PERMISSIONS.ACTIVITIES_ASSOCIATE_VISITOR)

  const visitorId = assertRequiredString(req.body.visitorId, 'visitorId')
  const companyId = assertValidObjectId(req.body.companyId, 'companyId')

  const company = await Company.findById(companyId).select('assignedSalesRepId companyName')
  if (!company) {
    throw new AppError('Company not found.', 404)
  }

  const scopeContext = await getScopeContextForUser(req.user)
  assertCompanyAccess(
    company,
    req.user,
    scopeContext,
    'You can only associate visitor activity with authorized companies.',
  )

  const updateResult = await Activity.updateMany(
    { visitorId, companyId: null },
    { $set: { companyId: company._id } },
  )

  const intentSummary = await recalculateCompanyIntent(company._id)

  return sendSuccess(res, {
    message: `Associated ${updateResult.modifiedCount} visitor activities with ${company.companyName}.`,
    data: {
      modifiedCount: updateResult.modifiedCount,
      intentScore: intentSummary.intentScore,
      intentClassification: intentSummary.intentClassification,
      rawPoints: intentSummary.rawPoints,
    },
  })
})

