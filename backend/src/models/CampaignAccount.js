import mongoose from 'mongoose'
import { CAMPAIGN_SELECTION_METHODS } from '../constants/enums.js'

const campaignAccountSchema = new mongoose.Schema(
  {
    campaignId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Campaign',
      required: true,
    },
    companyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Company',
      required: true,
    },
    addedAt: {
      type: Date,
      required: true,
      default: Date.now,
    },
    selectionMethod: {
      type: String,
      enum: CAMPAIGN_SELECTION_METHODS,
      default: 'manual',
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

campaignAccountSchema.index({ campaignId: 1, companyId: 1 }, { unique: true })
campaignAccountSchema.index({ companyId: 1, campaignId: 1 })

export const CampaignAccount = mongoose.model('CampaignAccount', campaignAccountSchema)

