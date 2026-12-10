import { LEAD_STATUSES, NOTIFICATION_TYPES, ROLES } from '../constants/enums.js'
import { Campaign } from '../models/Campaign.js'
import { Company } from '../models/Company.js'
import { Contact } from '../models/Contact.js'
import { Lead } from '../models/Lead.js'
import { User } from '../models/User.js'
import {
  PERMISSIONS,
  assertCompanyAccess,
  assertLeadAccess,
  assertPermission,
  getSalesManagerTeamContext,
  isRepInManagerTeam,
} from '../services/authorizationService.js'
import { checkCampaignTargetReached } from '../services/campaignMetricsService.js'
import { createAndEmitNotification } from '../services/notificationService.js'
import { AppError, asyncHandler } from '../utils/errors.js'
import { sendSuccess } from '../utils/apiResponse.js'
import { assertRequiredString, assertValidObjectId, parsePagination } from '../validators/common.js'

async function validateLeadReferences({ companyId, contactId, assignedToUserId, campaignId }, actor = null, teamContext = null) {
  assertValidObjectId(companyId, 'companyId')
  const company = await Company.findById(companyId).select('companyName assignedSalesRepId')
  if (!company) {
    throw new AppError('Referenced company not found.', 404)
  }

  if (actor) {
    assertCompanyAccess(
      company,
      actor,
      teamContext,
      'You do not have permission to create or manage leads for this company.',
    )
  }

  if (contactId) {
    assertValidObjectId(contactId, 'contactId')
    const contact = await Contact.findById(contactId).select('companyId')
    if (!contact) {
      throw new AppError('Referenced contact not found.', 404)
    }
    if (String(contact.companyId) !== String(company._id)) {
      throw new AppError('Contact must belong to the selected company.', 400)
    }
  }

  if (assignedToUserId) {
    assertValidObjectId(assignedToUserId, 'assignedToUserId')
    const assignee = await User.findById(assignedToUserId).select('role isActive managerId')
    if (!assignee || !assignee.isActive || assignee.role !== ROLES.SALES_REPRESENTATIVE) {
      throw new AppError('assignedToUserId must reference an active Sales Representative.', 400)
    }
    if (actor?.role === ROLES.SALES_MANAGER && !isRepInManagerTeam(assignee._id, teamContext)) {
      throw new AppError('Sales Managers can only assign leads to Sales Representatives on their team.', 403)
    }
  }

  if (campaignId) {
    assertValidObjectId(campaignId, 'campaignId')
    const campaignExists = await Campaign.exists({ _id: campaignId })
    if (!campaignExists) {
      throw new AppError('Referenced campaign not found.', 404)
    }
  }

  return company
}

export const listLeads = asyncHandler(async (req, res) => {
  assertPermission(req.user, PERMISSIONS.LEADS_READ)

  const filter = {}
  const teamContext = req.user.role === ROLES.SALES_MANAGER
    ? await getSalesManagerTeamContext(req.user._id)
    : null

  if (req.user.role === ROLES.SALES_REPRESENTATIVE) {
    filter.assignedToUserId = req.user._id
    if (req.query.assignedToUserId && String(req.query.assignedToUserId) !== String(req.user._id)) {
      throw new AppError('You can only view leads assigned to you.', 403)
    }
  } else if (req.user.role === ROLES.SALES_MANAGER) {
    filter.assignedToUserId = { $in: teamContext.teamRepIds }
    if (req.query.assignedToUserId) {
      const requestedRep = assertValidObjectId(req.query.assignedToUserId, 'assignedToUserId')
      if (!isRepInManagerTeam(requestedRep, teamContext)) {
        throw new AppError('You can only filter leads for Sales Representatives on your team.', 403)
      }
      filter.assignedToUserId = requestedRep
    }
  } else if (req.query.assignedToUserId) {
    filter.assignedToUserId = assertValidObjectId(req.query.assignedToUserId, 'assignedToUserId')
  }

  if (req.query.status && LEAD_STATUSES.includes(req.query.status)) {
    filter.status = req.query.status
  }
  if (req.query.companyId) {
    const requestedCompanyId = assertValidObjectId(req.query.companyId, 'companyId')
    if (req.user.role === ROLES.SALES_MANAGER && !teamContext.teamCompanyIdSet.has(String(requestedCompanyId))) {
      throw new AppError('You do not have access to leads for this company.', 403)
    }
    if (req.user.role === ROLES.SALES_REPRESENTATIVE) {
      const company = await Company.findById(requestedCompanyId).select('assignedSalesRepId').lean()
      if (!company || String(company.assignedSalesRepId) !== String(req.user._id)) {
        throw new AppError('You do not have access to leads for this company.', 403)
      }
    }
    filter.companyId = requestedCompanyId
  }

  const { page, limit, skip } = parsePagination(req.query)

  const [leads, total] = await Promise.all([
    Lead.find(filter)
      .populate('companyId', 'companyName intentScore intentClassification')
      .populate('contactId', 'firstName lastName email designation')
      .populate('assignedToUserId', 'name email')
      .populate('campaignId', 'campaignName')
      .sort({ updatedAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Lead.countDocuments(filter),
  ])

  return sendSuccess(res, {
    data: { leads },
    meta: { page, limit, total, totalPages: Math.ceil(total / limit) || 1 },
  })
})

export const createLead = asyncHandler(async (req, res) => {
  assertPermission(req.user, PERMISSIONS.LEADS_WRITE)

  const companyId = req.body.companyId
  const contactId = req.body.contactId || null
  const campaignId = req.body.campaignId || null
  let assignedToUserId = req.body.assignedToUserId || null

  if (req.user.role === ROLES.SALES_REPRESENTATIVE) {
    if (assignedToUserId && String(assignedToUserId) !== String(req.user._id)) {
      throw new AppError('Sales Representatives cannot assign leads to other users.', 403)
    }
    assignedToUserId = req.user._id
  }

  const teamContext = req.user.role === ROLES.SALES_MANAGER
    ? await getSalesManagerTeamContext(req.user._id)
    : null

  const company = await validateLeadReferences({
    companyId,
    contactId,
    assignedToUserId,
    campaignId,
  }, req.user, teamContext)

  const status = req.body.status || 'New'
  if (!LEAD_STATUSES.includes(status)) {
    throw new AppError(`Invalid lead status. Allowed values: ${LEAD_STATUSES.join(', ')}.`, 400)
  }

  // Duplicate prevention: prevent duplicate open lead for same company + contact
  if (contactId) {
    const duplicate = await Lead.findOne({
      companyId,
      contactId,
      status: { $nin: ['Converted', 'Lost'] },
    }).select('_id')
    if (duplicate) {
      throw new AppError('An open lead already exists for this company and contact.', 409)
    }
  }

  let estimatedValue
  if (req.body.estimatedValue !== undefined && req.body.estimatedValue !== null && req.body.estimatedValue !== '') {
    estimatedValue = Number(req.body.estimatedValue)
    if (!Number.isFinite(estimatedValue) || estimatedValue < 0) {
      throw new AppError('Estimated value must be a non-negative number.', 400)
    }
  }

  const followUpAt = req.body.followUpAt ? new Date(req.body.followUpAt) : null
  if (followUpAt && Number.isNaN(followUpAt.getTime())) {
    throw new AppError('Invalid followUpAt date.', 400)
  }

  const initialNotes = []
  if (typeof req.body.note === 'string' && req.body.note.trim()) {
    initialNotes.push({
      text: req.body.note.trim(),
      createdByUserId: req.user._id,
      createdAt: new Date(),
    })
  }

  const lead = await Lead.create({
    companyId,
    contactId,
    assignedToUserId,
    campaignId,
    status,
    notes: initialNotes,
    followUpAt,
    convertedAt: status === 'Converted' ? new Date() : null,
    estimatedValue,
    createdByUserId: req.user._id,
  })

  if (assignedToUserId && String(assignedToUserId) !== String(req.user._id)) {
    await createAndEmitNotification({
      userId: assignedToUserId,
      type: NOTIFICATION_TYPES.LEAD_ASSIGNED,
      message: `A new lead for ${company.companyName} (${status}) has been assigned to you.`,
      companyId: company._id,
      leadId: lead._id,
      campaignId,
    })
  }

  if (campaignId && status === 'Converted') {
    await checkCampaignTargetReached(campaignId)
  }

  const populated = await Lead.findById(lead._id)
    .populate('companyId', 'companyName intentScore intentClassification')
    .populate('contactId', 'firstName lastName email designation')
    .populate('assignedToUserId', 'name email')
    .populate('campaignId', 'campaignName')

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Lead created successfully.',
    data: { lead: populated.toJSON() },
  })
})

export const getLead = asyncHandler(async (req, res) => {
  assertPermission(req.user, PERMISSIONS.LEADS_READ)

  const leadId = assertValidObjectId(req.params.id, 'lead ID')
  const lead = await Lead.findById(leadId)
    .populate('companyId', 'companyName intentScore intentClassification')
    .populate('contactId', 'firstName lastName email designation')
    .populate('assignedToUserId', 'name email')
    .populate('campaignId', 'campaignName')
    .populate('notes.createdByUserId', 'name role')
    .lean()

  if (!lead) {
    throw new AppError('Lead not found.', 404)
  }

  const teamContext = req.user.role === ROLES.SALES_MANAGER
    ? await getSalesManagerTeamContext(req.user._id)
    : null
  assertLeadAccess(lead, req.user, teamContext)

  return sendSuccess(res, { data: { lead } })
})

export const updateLead = asyncHandler(async (req, res) => {
  assertPermission(req.user, PERMISSIONS.LEADS_WRITE)

  const leadId = assertValidObjectId(req.params.id, 'lead ID')
  const lead = await Lead.findById(leadId)
  if (!lead) {
    throw new AppError('Lead not found.', 404)
  }

  const teamContext = req.user.role === ROLES.SALES_MANAGER
    ? await getSalesManagerTeamContext(req.user._id)
    : null
  assertLeadAccess(lead, req.user, teamContext, 'You do not have permission to update this lead.')

  const previousStatus = lead.status
  const previousAssignee = lead.assignedToUserId ? String(lead.assignedToUserId) : null

  if (req.body.contactId !== undefined) {
    await validateLeadReferences({
      companyId: lead.companyId,
      contactId: req.body.contactId || null,
    })
    lead.contactId = req.body.contactId || null
  }

  if (req.body.assignedToUserId !== undefined) {
    assertPermission(req.user, PERMISSIONS.LEADS_ASSIGN, 'Only Admin or Sales Manager can assign or reassign leads.')
    await validateLeadReferences({
      companyId: lead.companyId,
      assignedToUserId: req.body.assignedToUserId || null,
    }, req.user, teamContext)
    lead.assignedToUserId = req.body.assignedToUserId || null
  }

  if (req.body.campaignId !== undefined) {
    await validateLeadReferences({
      companyId: lead.companyId,
      campaignId: req.body.campaignId || null,
    })
    lead.campaignId = req.body.campaignId || null
  }

  if (req.body.status !== undefined) {
    if (!LEAD_STATUSES.includes(req.body.status)) {
      throw new AppError(`Invalid lead status. Allowed values: ${LEAD_STATUSES.join(', ')}.`, 400)
    }
    lead.status = req.body.status
    if (req.body.status === 'Converted' && !lead.convertedAt) {
      lead.convertedAt = new Date()
    } else if (req.body.status !== 'Converted') {
      lead.convertedAt = null
    }
  }

  if (req.body.followUpAt !== undefined) {
    if (!req.body.followUpAt) {
      lead.followUpAt = null
    } else {
      const parsed = new Date(req.body.followUpAt)
      if (Number.isNaN(parsed.getTime())) {
        throw new AppError('Invalid followUpAt date.', 400)
      }
      lead.followUpAt = parsed
    }
  }

  if (req.body.estimatedValue !== undefined) {
    if (req.body.estimatedValue === null || req.body.estimatedValue === '') {
      lead.estimatedValue = undefined
    } else {
      const value = Number(req.body.estimatedValue)
      if (!Number.isFinite(value) || value < 0) {
        throw new AppError('Estimated value must be a non-negative number.', 400)
      }
      lead.estimatedValue = value
    }
  }

  if (typeof req.body.note === 'string' && req.body.note.trim()) {
    lead.notes.push({
      text: req.body.note.trim(),
      createdByUserId: req.user._id,
      createdAt: new Date(),
    })
  }

  await lead.save()

  const company = await Company.findById(lead.companyId).select('companyName').lean()
  const companyLabel = company?.companyName || 'Account'

  const newAssignee = lead.assignedToUserId ? String(lead.assignedToUserId) : null
  if (newAssignee && newAssignee !== previousAssignee && newAssignee !== String(req.user._id)) {
    await createAndEmitNotification({
      userId: newAssignee,
      type: NOTIFICATION_TYPES.LEAD_ASSIGNED,
      message: `Lead for ${companyLabel} has been assigned to you.`,
      companyId: lead.companyId,
      leadId: lead._id,
      campaignId: lead.campaignId,
    })
  }

  if (lead.status !== previousStatus) {
    const notifyTargets = new Set()
    if (lead.assignedToUserId && String(lead.assignedToUserId) !== String(req.user._id)) {
      notifyTargets.add(String(lead.assignedToUserId))
    }
    if (lead.createdByUserId && String(lead.createdByUserId) !== String(req.user._id)) {
      notifyTargets.add(String(lead.createdByUserId))
    }

    await Promise.all(
      [...notifyTargets].map((userId) =>
        createAndEmitNotification({
          userId,
          type: NOTIFICATION_TYPES.LEAD_STATUS_CHANGED,
          message: `Lead for ${companyLabel} moved from ${previousStatus} to ${lead.status}.`,
          companyId: lead.companyId,
          leadId: lead._id,
          campaignId: lead.campaignId,
        }),
      ),
    )

    if (lead.campaignId && lead.status === 'Converted') {
      await checkCampaignTargetReached(lead.campaignId)
    }
  }

  const populated = await Lead.findById(lead._id)
    .populate('companyId', 'companyName intentScore intentClassification')
    .populate('contactId', 'firstName lastName email designation')
    .populate('assignedToUserId', 'name email')
    .populate('campaignId', 'campaignName')

  return sendSuccess(res, {
    message: 'Lead updated successfully.',
    data: { lead: populated.toJSON() },
  })
})

export const addLeadNote = asyncHandler(async (req, res) => {
  assertPermission(req.user, PERMISSIONS.LEADS_WRITE)

  const leadId = assertValidObjectId(req.params.id, 'lead ID')
  const text = assertRequiredString(req.body.text, 'Note text')

  const lead = await Lead.findById(leadId)
  if (!lead) {
    throw new AppError('Lead not found.', 404)
  }

  const teamContext = req.user.role === ROLES.SALES_MANAGER
    ? await getSalesManagerTeamContext(req.user._id)
    : null
  assertLeadAccess(lead, req.user, teamContext, 'You do not have permission to add notes to this lead.')

  lead.notes.push({
    text,
    createdByUserId: req.user._id,
    createdAt: new Date(),
  })

  await lead.save()
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Note added to lead.',
    data: { notes: lead.notes },
  })
})

