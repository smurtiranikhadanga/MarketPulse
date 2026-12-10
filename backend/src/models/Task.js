import mongoose from 'mongoose'
import { TASK_STORED_STATUSES } from '../constants/enums.js'

const taskSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Task title is required.'],
      trim: true,
      maxlength: 200,
    },
    assignedToUserId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Task assignee is required.'],
    },
    companyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Company',
      default: null,
    },
    leadId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Lead',
      default: null,
    },
    dueAt: {
      type: Date,
      required: [true, 'Task due date is required.'],
    },
    status: {
      type: String,
      required: true,
      enum: TASK_STORED_STATUSES,
      default: 'Pending',
    },
    completedAt: {
      type: Date,
      default: null,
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

taskSchema.pre('validate', function requireAssociation(next) {
  if (!this.companyId && !this.leadId) {
    this.invalidate('companyId', 'Task must be associated with a company or a lead.')
  }
  next()
})

taskSchema.index({ assignedToUserId: 1, status: 1, dueAt: 1 })
taskSchema.index({ companyId: 1, dueAt: 1 }, { partialFilterExpression: { companyId: { $type: 'objectId' } } })
taskSchema.index({ leadId: 1, dueAt: 1 }, { partialFilterExpression: { leadId: { $type: 'objectId' } } })

export const Task = mongoose.model('Task', taskSchema)

