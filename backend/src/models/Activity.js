import mongoose from 'mongoose'
import { ACTIVITY_EVENT_TYPE_VALUES } from '../constants/enums.js'

const activitySchema = new mongoose.Schema(
  {
    companyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Company',
      default: null,
    },
    visitorId: {
      type: String,
      trim: true,
      default: null,
    },
    campaignId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Campaign',
      default: null,
    },
    eventType: {
      type: String,
      required: [true, 'Event type is required.'],
      enum: ACTIVITY_EVENT_TYPE_VALUES,
    },
    visitedPage: {
      type: String,
      required: [true, 'Visited page is required.'],
      trim: true,
      maxlength: 300,
    },
    occurredAt: {
      type: Date,
      required: true,
      default: Date.now,
    },
    sessionId: {
      type: String,
      required: [true, 'Session identifier is required.'],
      trim: true,
      maxlength: 120,
    },
    sourceEventId: {
      type: String,
      trim: true,
      default: undefined,
    },
    pointsAwarded: {
      type: Number,
      required: true,
      default: 0,
      min: 0,
    },
    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: undefined,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.__v
        return ret
      },
    },
  },
)

activitySchema.pre('validate', function requireCompanyOrVisitor(next) {
  const hasCompany = Boolean(this.companyId)
  const hasVisitor = typeof this.visitorId === 'string' && this.visitorId.trim().length > 0
  if (!hasCompany && !hasVisitor) {
    this.invalidate('companyId', 'Activity must include either companyId or visitorId.')
  }
  next()
})

activitySchema.index({ companyId: 1, occurredAt: -1 })
activitySchema.index({ visitorId: 1, occurredAt: -1 }, { partialFilterExpression: { visitorId: { $type: 'string', $gt: '' } } })
activitySchema.index({ eventType: 1, occurredAt: -1 })
activitySchema.index({ sessionId: 1, occurredAt: -1 })
activitySchema.index({ campaignId: 1, occurredAt: -1 })
activitySchema.index(
  { sourceEventId: 1 },
  { unique: true, partialFilterExpression: { sourceEventId: { $type: 'string', $gt: '' } } },
)

export const Activity = mongoose.model('Activity', activitySchema)

