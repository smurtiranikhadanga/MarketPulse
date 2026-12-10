import { ACTIVITY_EVENT_TYPES, ACTIVITY_EVENT_TYPE_VALUES, ACTIVITY_WEIGHTS } from '../constants/enums.js'
import { Activity } from '../models/Activity.js'
import { Campaign } from '../models/Campaign.js'
import { Company } from '../models/Company.js'
import { AppError } from '../utils/errors.js'
import { assertRequiredString, assertValidObjectId, parseOptionalString } from '../validators/common.js'
import { checkCampaignTargetReached } from './campaignMetricsService.js'
import { recalculateCompanyIntent } from './intentService.js'

const REPEAT_VISIT_WINDOW_MS = 24 * 60 * 60 * 1000

export async function recordActivity(payload = {}) {
  const eventType = assertRequiredString(payload.eventType, 'Event type')
  if (!ACTIVITY_EVENT_TYPE_VALUES.includes(eventType)) {
    throw new AppError(`Invalid event type. Expected one of: ${ACTIVITY_EVENT_TYPE_VALUES.join(', ')}.`, 400)
  }

  const visitedPage = assertRequiredString(payload.visitedPage, 'Visited page')
  const sessionId = assertRequiredString(payload.sessionId, 'Session ID')

  const companyId = payload.companyId ? assertValidObjectId(payload.companyId, 'companyId') : null
  const visitorId = parseOptionalString(payload.visitorId) || null
  const campaignId = payload.campaignId ? assertValidObjectId(payload.campaignId, 'campaignId') : null
  const sourceEventId = parseOptionalString(payload.sourceEventId)

  if (!companyId && !visitorId) {
    throw new AppError('Either companyId or visitorId is required.', 400)
  }

  const occurredAt = payload.occurredAt ? new Date(payload.occurredAt) : new Date()
  if (Number.isNaN(occurredAt.getTime())) {
    throw new AppError('Invalid occurredAt timestamp.', 400)
  }

  if (companyId) {
    const companyExists = await Company.exists({ _id: companyId })
    if (!companyExists) {
      throw new AppError('Referenced company does not exist.', 404)
    }
  }

  if (campaignId) {
    const campaignExists = await Campaign.exists({ _id: campaignId })
    if (!campaignExists) {
      throw new AppError('Referenced campaign does not exist.', 404)
    }
  }

  // Deduplicate retries carrying the same stable sourceEventId
  if (sourceEventId) {
    const existingBySourceId = await Activity.findOne({ sourceEventId })
    if (existingBySourceId) {
      return {
        activity: existingBySourceId,
        deduplicated: true,
        deduplicationReason: 'sourceEventId',
        intentSummary: null,
      }
    }
  }

  let pointsAwarded = ACTIVITY_WEIGHTS[eventType] ?? 0
  let repeatWindowSuppressed = false

  // Owner-approved rule: Repeated Visit counts once per 24-hour window per company or visitor
  if (eventType === ACTIVITY_EVENT_TYPES.REPEATED_VISIT) {
    const windowStart = new Date(occurredAt.getTime() - REPEAT_VISIT_WINDOW_MS)
    const windowEnd = new Date(occurredAt.getTime() + REPEAT_VISIT_WINDOW_MS)
    const scopeFilter = companyId ? { companyId } : { visitorId }

    const priorScoredRepeat = await Activity.findOne({
      ...scopeFilter,
      eventType: ACTIVITY_EVENT_TYPES.REPEATED_VISIT,
      pointsAwarded: { $gt: 0 },
      occurredAt: { $gte: windowStart, $lte: windowEnd },
    }).select('_id')

    if (priorScoredRepeat) {
      pointsAwarded = 0
      repeatWindowSuppressed = true
    }
  }

  const metadata = payload.metadata && typeof payload.metadata === 'object' && !Array.isArray(payload.metadata)
    ? { ...payload.metadata }
    : {}

  if (repeatWindowSuppressed) {
    metadata.repeatWindowSuppressed = true
  }

  let activity
  try {
    activity = await Activity.create({
      companyId,
      visitorId,
      campaignId,
      eventType,
      visitedPage,
      occurredAt,
      sessionId,
      sourceEventId,
      pointsAwarded,
      metadata: Object.keys(metadata).length > 0 ? metadata : undefined,
    })
  } catch (err) {
    if (err.code === 11000 && sourceEventId) {
      const existing = await Activity.findOne({ sourceEventId })
      if (existing) {
        return {
          activity: existing,
          deduplicated: true,
          deduplicationReason: 'sourceEventId',
          intentSummary: null,
        }
      }
    }
    throw err
  }

  let intentSummary = null
  if (companyId) {
    const updated = await recalculateCompanyIntent(companyId)
    intentSummary = {
      rawPoints: updated.rawPoints,
      intentScore: updated.intentScore,
      intentClassification: updated.intentClassification,
    }
  }

  if (campaignId && eventType === ACTIVITY_EVENT_TYPES.CONTACT_FORM_SUBMISSION) {
    await checkCampaignTargetReached(campaignId)
  }

  return {
    activity,
    deduplicated: false,
    repeatWindowSuppressed,
    intentSummary,
  }
}

