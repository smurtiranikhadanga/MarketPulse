import { CAMPAIGN_STATUSES, CAMPAIGN_TARGET_METRICS, ROLES } from '../constants/enums.js'
import { Campaign } from '../models/Campaign.js'
import { CampaignAccount } from '../models/CampaignAccount.js'
import { Company } from '../models/Company.js'
import {
  PERMISSIONS,
  assertPermission,
  getSalesManagerTeamContext,
} from '../services/authorizationService.js'
import { checkCampaignTargetReached, getCampaignMetrics } from '../services/campaignMetricsService.js'
import { AppError, asyncHandler } from '../utils/errors.js'
import { sendSuccess } from '../utils/apiResponse.js'
import {
  assertRequiredString,
  assertValidObjectId,
  escapeRegex,
  parseOptionalString,
  parsePagination,
} from '../validators/common.js'

function buildAudienceQuery(campaign) {
  const query = {}
  if (campaign.targetIndustry) {
    query.industry = new RegExp(`^${escapeRegex(campaign.targetIndustry)}$`, 'i')
  }
  if (campaign.targetLocation) {
    query.location = new RegExp(escapeRegex(campaign.targetLocation), 'i')
  }
  if (Number.isFinite(campaign.minimumIntentScore)) {
    query.intentScore = { $gte: campaign.minimumIntentScore }
  }
  return query
}

export const listCampaigns = asyncHandler(async (req, res) => {
  assertPermission(req.user, PERMISSIONS.CAMPAIGNS_READ)

  const filter = {}
  if (req.query.status && CAMPAIGN_STATUSES.includes(req.query.status)) {
    filter.status = req.query.status
  }
  if (typeof req.query.search === 'string' && req.query.search.trim()) {
    filter.campaignName = new RegExp(escapeRegex(req.query.search.trim()), 'i')
  }

  const { page, limit, skip } = parsePagination(req.query)

  const [campaigns, total] = await Promise.all([
    Campaign.find(filter)
      .populate('createdByUserId', 'name email role')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Campaign.countDocuments(filter),
  ])

  const enriched = await Promise.all(
    campaigns.map(async (campaign) => ({
      ...campaign,
      metrics: await getCampaignMetrics(campaign._id),
    })),
  )

  return sendSuccess(res, {
    data: { campaigns: enriched },
    meta: { page, limit, total, totalPages: Math.ceil(total / limit) || 1 },
  })
})

export const createCampaign = asyncHandler(async (req, res) => {
  assertPermission(req.user, PERMISSIONS.CAMPAIGNS_MANAGE)

  const campaignName = assertRequiredString(req.body.campaignName, 'Campaign name')
  const normalizedCampaignName = campaignName.toLowerCase()

  const duplicate = await Campaign.findOne({ normalizedCampaignName }).select('_id')
  if (duplicate) {
    throw new AppError('A campaign with this name already exists.', 409)
  }

  const status = req.body.status || 'Draft'
  if (!CAMPAIGN_STATUSES.includes(status)) {
    throw new AppError(`Invalid campaign status. Allowed values: ${CAMPAIGN_STATUSES.join(', ')}.`, 400)
  }

  let minimumIntentScore
  if (req.body.minimumIntentScore !== undefined && req.body.minimumIntentScore !== null && req.body.minimumIntentScore !== '') {
    minimumIntentScore = Number(req.body.minimumIntentScore)
    if (!Number.isFinite(minimumIntentScore) || minimumIntentScore < 0 || minimumIntentScore > 100) {
      throw new AppError('minimumIntentScore must be between 0 and 100.', 400)
    }
  }

  const startDate = req.body.startDate ? new Date(req.body.startDate) : null
  const endDate = req.body.endDate ? new Date(req.body.endDate) : null
  if ((startDate && Number.isNaN(startDate.getTime())) || (endDate && Number.isNaN(endDate.getTime()))) {
    throw new AppError('Invalid campaign start or end date.', 400)
  }
  if (startDate && endDate && startDate > endDate) {
    throw new AppError('End date must be on or after start date.', 400)
  }

  const targetMetric = req.body.targetMetric || undefined
  if (targetMetric && !CAMPAIGN_TARGET_METRICS.includes(targetMetric)) {
    throw new AppError('Invalid targetMetric.', 400)
  }

  let targetValue
  if (req.body.targetValue !== undefined && req.body.targetValue !== null && req.body.targetValue !== '') {
    targetValue = Number(req.body.targetValue)
    if (!Number.isFinite(targetValue) || targetValue <= 0) {
      throw new AppError('targetValue must be greater than zero.', 400)
    }
  }

  const campaign = await Campaign.create({
    campaignName,
    normalizedCampaignName,
    description: parseOptionalString(req.body.description),
    targetIndustry: parseOptionalString(req.body.targetIndustry),
    targetLocation: parseOptionalString(req.body.targetLocation),
    minimumIntentScore,
    startDate,
    endDate,
    status,
    createdByUserId: req.user._id,
    targetMetric,
    targetValue,
  })

  if (Array.isArray(req.body.companyIds) && req.body.companyIds.length > 0) {
    const validIds = [...new Set(req.body.companyIds)].map((id) => assertValidObjectId(id, 'companyId'))
    const existingCompanies = await Company.find({ _id: { $in: validIds } }).select('_id').lean()
    await Promise.all(
      existingCompanies.map((company) =>
        CampaignAccount.updateOne(
          { campaignId: campaign._id, companyId: company._id },
          { $setOnInsert: { campaignId: campaign._id, companyId: company._id, selectionMethod: 'manual' } },
          { upsert: true },
        ),
      ),
    )
    await checkCampaignTargetReached(campaign._id)
  }

  const metrics = await getCampaignMetrics(campaign._id)
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Campaign created successfully.',
    data: { campaign: { ...campaign.toJSON(), metrics } },
  })
})

export const getCampaignDetails = asyncHandler(async (req, res) => {
  assertPermission(req.user, PERMISSIONS.CAMPAIGNS_READ)

  const campaignId = assertValidObjectId(req.params.id, 'campaign ID')
  const campaign = await Campaign.findById(campaignId)
    .populate('createdByUserId', 'name email role')
    .lean()

  if (!campaign) {
    throw new AppError('Campaign not found.', 404)
  }

  const teamContext = req.user.role === ROLES.SALES_MANAGER
    ? await getSalesManagerTeamContext(req.user._id)
    : null

  const accountQuery = { campaignId }
  const audienceQuery = buildAudienceQuery(campaign)
  if (teamContext) {
    accountQuery.companyId = { $in: teamContext.teamCompanyIds }
    audienceQuery._id = { $in: teamContext.teamCompanyIds }
  }

  const [accounts, metrics, matchingCompanies] = await Promise.all([
    CampaignAccount.find(accountQuery)
      .populate('companyId', 'companyName industry location companySize intentScore intentClassification status')
      .sort({ addedAt: -1 })
      .lean(),
    getCampaignMetrics(campaignId),
    Company.find(audienceQuery)
      .select('companyName industry location companySize intentScore intentClassification status')
      .sort({ intentScore: -1 })
      .limit(50)
      .lean(),
  ])

  return sendSuccess(res, {
    data: {
      campaign,
      accounts,
      matchingCompanies,
      metrics,
    },
  })
})

export const updateCampaign = asyncHandler(async (req, res) => {
  assertPermission(req.user, PERMISSIONS.CAMPAIGNS_MANAGE)

  const campaignId = assertValidObjectId(req.params.id, 'campaign ID')
  const campaign = await Campaign.findById(campaignId)
  if (!campaign) {
    throw new AppError('Campaign not found.', 404)
  }

  if (req.body.campaignName !== undefined) {
    const name = assertRequiredString(req.body.campaignName, 'Campaign name')
    const normalized = name.toLowerCase()
    const duplicate = await Campaign.findOne({ normalizedCampaignName: normalized, _id: { $ne: campaignId } }).select('_id')
    if (duplicate) {
      throw new AppError('Another campaign with this name already exists.', 409)
    }
    campaign.campaignName = name
    campaign.normalizedCampaignName = normalized
  }

  if (req.body.description !== undefined) campaign.description = parseOptionalString(req.body.description)
  if (req.body.targetIndustry !== undefined) campaign.targetIndustry = parseOptionalString(req.body.targetIndustry)
  if (req.body.targetLocation !== undefined) campaign.targetLocation = parseOptionalString(req.body.targetLocation)

  if (req.body.minimumIntentScore !== undefined) {
    if (req.body.minimumIntentScore === null || req.body.minimumIntentScore === '') {
      campaign.minimumIntentScore = undefined
    } else {
      const score = Number(req.body.minimumIntentScore)
      if (!Number.isFinite(score) || score < 0 || score > 100) {
        throw new AppError('minimumIntentScore must be between 0 and 100.', 400)
      }
      campaign.minimumIntentScore = score
    }
  }

  if (req.body.status !== undefined) {
    if (!CAMPAIGN_STATUSES.includes(req.body.status)) {
      throw new AppError('Invalid campaign status.', 400)
    }
    campaign.status = req.body.status
  }

  if (req.body.startDate !== undefined) {
    campaign.startDate = req.body.startDate ? new Date(req.body.startDate) : null
  }
  if (req.body.endDate !== undefined) {
    campaign.endDate = req.body.endDate ? new Date(req.body.endDate) : null
  }

  await campaign.save()
  const metrics = await getCampaignMetrics(campaign._id)

  return sendSuccess(res, {
    message: 'Campaign updated successfully.',
    data: { campaign: { ...campaign.toJSON(), metrics } },
  })
})

export const addCampaignAccounts = asyncHandler(async (req, res) => {
  assertPermission(req.user, PERMISSIONS.CAMPAIGNS_MANAGE)

  const campaignId = assertValidObjectId(req.params.id, 'campaign ID')
  const campaign = await Campaign.findById(campaignId)
  if (!campaign) {
    throw new AppError('Campaign not found.', 404)
  }

  let targetCompanyIds = []
  let selectionMethod = 'manual'

  if (req.body.matchCriteria === true) {
    const matched = await Company.find(buildAudienceQuery(campaign)).select('_id').lean()
    targetCompanyIds = matched.map((c) => String(c._id))
    selectionMethod = 'criteria'
  } else if (Array.isArray(req.body.companyIds) && req.body.companyIds.length > 0) {
    targetCompanyIds = [...new Set(req.body.companyIds)].map((id) => assertValidObjectId(id, 'companyId'))
  } else {
    throw new AppError('Provide companyIds or matchCriteria=true.', 400)
  }

  const validCompanies = await Company.find({ _id: { $in: targetCompanyIds } }).select('_id').lean()
  if (validCompanies.length !== targetCompanyIds.length) {
    throw new AppError('One or more referenced companies were not found.', 404)
  }

  let addedCount = 0
  for (const company of validCompanies) {
    const resUpsert = await CampaignAccount.updateOne(
      { campaignId: campaign._id, companyId: company._id },
      { $setOnInsert: { campaignId: campaign._id, companyId: company._id, selectionMethod } },
      { upsert: true },
    )
    if (resUpsert.upsertedCount > 0) addedCount += 1
  }

  await checkCampaignTargetReached(campaign._id)
  const metrics = await getCampaignMetrics(campaign._id)

  return sendSuccess(res, {
    statusCode: 201,
    message: `Added ${addedCount} company account(s) to campaign.`,
    data: { addedCount, metrics },
  })
})

export const removeCampaignAccount = asyncHandler(async (req, res) => {
  assertPermission(req.user, PERMISSIONS.CAMPAIGNS_MANAGE)

  const campaignId = assertValidObjectId(req.params.id, 'campaign ID')
  const companyId = assertValidObjectId(req.params.companyId, 'company ID')

  const deleted = await CampaignAccount.findOneAndDelete({ campaignId, companyId })
  if (!deleted) {
    throw new AppError('Company is not associated with this campaign.', 404)
  }

  const metrics = await getCampaignMetrics(campaignId)
  return sendSuccess(res, {
    message: 'Company removed from campaign.',
    data: { metrics },
  })
})

export const deleteCampaign = asyncHandler(async (req, res) => {
  assertPermission(req.user, PERMISSIONS.CAMPAIGNS_MANAGE)

  const campaignId = assertValidObjectId(req.params.id, 'campaign ID')
  const campaign = await Campaign.findById(campaignId)
  if (!campaign) {
    throw new AppError('Campaign not found.', 404)
  }

  await CampaignAccount.deleteMany({ campaignId })
  await Campaign.findByIdAndDelete(campaignId)

  return sendSuccess(res, { message: 'Campaign deleted successfully.' })
})

