import mongoose from 'mongoose'
import {
  COMPANY_SIZES,
  COMPANY_STATUSES,
  INTENT_CLASSIFICATIONS,
  INTENT_CLASSIFICATION_VALUES,
} from '../constants/enums.js'

const companySchema = new mongoose.Schema(
  {
    companyName: {
      type: String,
      required: [true, 'Company name is required.'],
      trim: true,
      maxlength: 180,
    },
    normalizedCompanyName: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
    },
    website: {
      type: String,
      trim: true,
      default: undefined,
    },
    industry: {
      type: String,
      trim: true,
      default: undefined,
    },
    location: {
      type: String,
      trim: true,
      default: undefined,
    },
    employeeCount: {
      type: Number,
      min: [0, 'Employee count cannot be negative.'],
      validate: {
        validator: (value) => value === undefined || value === null || Number.isInteger(value),
        message: 'Employee count must be an integer.',
      },
    },
    annualRevenue: {
      type: Number,
      min: [0, 'Annual revenue cannot be negative.'],
    },
    companySize: {
      type: String,
      enum: COMPANY_SIZES,
    },
    status: {
      type: String,
      required: true,
      enum: COMPANY_STATUSES,
      default: 'Prospect',
    },
    intentScore: {
      type: Number,
      required: true,
      default: 0,
      min: 0,
      max: 100,
    },
    intentClassification: {
      type: String,
      required: true,
      enum: INTENT_CLASSIFICATION_VALUES,
      default: INTENT_CLASSIFICATIONS.LOW,
    },
    assignedSalesRepId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    description: {
      type: String,
      trim: true,
      maxlength: 2000,
    },
    archivedAt: {
      type: Date,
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

companySchema.pre('validate', function normalizeName(next) {
  if (typeof this.companyName === 'string' && this.companyName.trim()) {
    this.normalizedCompanyName = this.companyName.trim().toLowerCase()
  }
  next()
})

companySchema.index({ normalizedCompanyName: 1 }, { unique: true })
companySchema.index({ industry: 1, location: 1, companySize: 1, status: 1 })
companySchema.index({ intentScore: -1 })
companySchema.index({ annualRevenue: -1 })
companySchema.index({ assignedSalesRepId: 1, status: 1 })

export const Company = mongoose.model('Company', companySchema)

