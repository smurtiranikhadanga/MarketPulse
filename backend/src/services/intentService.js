import { Activity } from '../models/Activity.js'
import { Company } from '../models/Company.js'
import { INTENT_CLASSIFICATIONS } from '../constants/enums.js'
import { AppError } from '../utils/errors.js'
import { notifyHighIntentStakeholders } from './notificationService.js'

export function classifyIntentScore(score) {
  if (score >= 70) return INTENT_CLASSIFICATIONS.HIGH
  if (score >= 40) return INTENT_CLASSIFICATIONS.MEDIUM
  return INTENT_CLASSIFICATIONS.LOW
}

export async function getCompanyIntentSummary(companyId) {
  const company = await Company.findById(companyId)
  if (!company) {
    throw new AppError('Company not found.', 404)
  }

  const activities = await Activity.find({ companyId })
    .sort({ occurredAt: -1, createdAt: -1 })
    .lean()

  const rawPoints = activities.reduce((sum, item) => sum + (item.pointsAwarded || 0), 0)

  const breakdownMap = new Map()
  for (const activity of activities) {
    const existing = breakdownMap.get(activity.eventType) || {
      eventType: activity.eventType,
      count: 0,
      points: 0,
    }
    existing.count += 1
    existing.points += activity.pointsAwarded || 0
    breakdownMap.set(activity.eventType, existing)
  }

  return {
    companyId: String(company._id),
    intentScore: company.intentScore,
    intentClassification: company.intentClassification,
    rawPoints,
    cappedAt: 100,
    breakdown: [...breakdownMap.values()],
  }
}

export async function recalculateCompanyIntent(companyId, { notifyOnHighIntent = true } = {}) {
  const company = await Company.findById(companyId)
  if (!company) {
    throw new AppError('Company not found.', 404)
  }

  const previousScore = company.intentScore || 0
  const [aggregation] = await Activity.aggregate([
    { $match: { companyId: company._id } },
    { $group: { _id: null, rawPoints: { $sum: '$pointsAwarded' } } },
  ])

  const rawPoints = aggregation?.rawPoints ?? 0
  const intentScore = Math.min(100, Math.max(0, rawPoints))
  const intentClassification = classifyIntentScore(intentScore)

  company.intentScore = intentScore
  company.intentClassification = intentClassification
  await company.save()

  if (notifyOnHighIntent && previousScore < 70 && intentScore >= 70) {
    await notifyHighIntentStakeholders(company)
  }

  return {
    company,
    rawPoints,
    intentScore,
    intentClassification,
  }
}

