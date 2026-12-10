import mongoose from 'mongoose'
import { LEAD_STATUSES } from '../constants/enums.js'

const leadNoteSchema = new mongoose.Schema(
  {
    text: {
      type: String,
      required: [true, 'Note text is required.'],
      trim: true,
      maxlength: 2000,
    },
    createdByUserId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    createdAt: {
      type: Date,
      required: true,
      default: Date.now,
    },
  },
  { _id: true },
)

const leadSchema = new mongoose.Schema(
  {
    companyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Company',
      required: [true, 'Company is required for a lead.'],
    },
    contactId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Contact',
      default: null,
    },
    assignedToUserId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    campaignId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Campaign',
      default: null,
    },
    status: {
      type: String,
      required: true,
      enum: LEAD_STATUSES,
      default: 'New',
    },
    notes: {
      type: [leadNoteSchema],
      default: [],
    },
    followUpAt: {
      type: Date,
      default: null,
    },
    convertedAt: {
      type: Date,
      default: null,
    },
    estimatedValue: {
      type: Number,
      min: [0, 'Estimated value cannot be negative.'],
    },
    createdByUserId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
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

leadSchema.index({ assignedToUserId: 1, status: 1, updatedAt: -1 })
leadSchema.index({ companyId: 1, status: 1 })
leadSchema.index({ contactId: 1 })
leadSchema.index({ campaignId: 1 })
leadSchema.index({ followUpAt: 1 }, { partialFilterExpression: { followUpAt: { $type: 'date' } } })

export const Lead = mongoose.model('Lead', leadSchema)

