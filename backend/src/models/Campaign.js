import mongoose from 'mongoose'
import { CAMPAIGN_STATUSES, CAMPAIGN_TARGET_METRICS } from '../constants/enums.js'

const campaignSchema = new mongoose.Schema(
  {
    campaignName: {
      type: String,
      required: [true, 'Campaign name is required.'],
      trim: true,
      maxlength: 180,
    },
    normalizedCampaignName: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
    },
    description: {
      type: String,
      trim: true,
      maxlength: 2000,
    },
    targetIndustry: {
      type: String,
      trim: true,
    },
    targetLocation: {
      type: String,
      trim: true,
    },
    minimumIntentScore: {
      type: Number,
      min: 0,
      max: 100,
    },
    startDate: {
      type: Date,
      default: null,
    },
    endDate: {
      type: Date,
      default: null,
    },
    status: {
      type: String,
      required: true,
      enum: CAMPAIGN_STATUSES,
      default: 'Draft',
    },
    createdByUserId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    targetMetric: {
      type: String,
      enum: CAMPAIGN_TARGET_METRICS,
    },
    targetValue: {
      type: Number,
      min: [1, 'Target value must be greater than zero.'],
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

campaignSchema.pre('validate', function validateCampaign(next) {
  if (typeof this.campaignName === 'string' && this.campaignName.trim()) {
    this.normalizedCampaignName = this.campaignName.trim().toLowerCase()
  }
  if (this.startDate && this.endDate && this.startDate > this.endDate) {
    this.invalidate('endDate', 'End date must be on or after start date.')
  }
  if ((this.targetMetric && !this.targetValue) || (!this.targetMetric && this.targetValue !== undefined)) {
    this.invalidate('targetMetric', 'targetMetric and targetValue must be provided together.')
  }
  next()
})

campaignSchema.index({ normalizedCampaignName: 1 }, { unique: true })
campaignSchema.index({ status: 1, startDate: 1, endDate: 1 })
campaignSchema.index({ createdByUserId: 1, createdAt: -1 })

export const Campaign = mongoose.model('Campaign', campaignSchema)

