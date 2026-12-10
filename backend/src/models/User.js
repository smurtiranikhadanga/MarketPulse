import mongoose from 'mongoose'
import { ROLE_VALUES } from '../constants/enums.js'

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required.'],
      trim: true,
      maxlength: 120,
    },
    email: {
      type: String,
      required: [true, 'Email is required.'],
      trim: true,
      lowercase: true,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Please provide a valid email address.'],
    },
    passwordHash: {
      type: String,
      required: function requirePasswordForLocal() {
        return this.authProvider !== 'google'
      },
      select: false,
    },
    authProvider: {
      type: String,
      enum: ['local', 'google'],
      default: 'local',
    },
    googleSub: {
      type: String,
      trim: true,
      default: undefined,
    },
    avatarUrl: {
      type: String,
      trim: true,
      default: undefined,
    },
    role: {
      type: String,
      required: true,
      enum: ROLE_VALUES,
    },
    isActive: {
      type: Boolean,
      required: true,
      default: true,
    },
    managerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    tokenVersion: {
      type: Number,
      required: true,
      default: 0,
      select: false,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.passwordHash
        delete ret.tokenVersion
        delete ret.__v
        return ret
      },
    },
  },
)

userSchema.index({ email: 1 }, { unique: true })
userSchema.index(
  { googleSub: 1 },
  { unique: true, partialFilterExpression: { googleSub: { $type: 'string', $gt: '' } } },
)
userSchema.index({ role: 1, managerId: 1, isActive: 1 })

export const User = mongoose.model('User', userSchema)
