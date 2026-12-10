import bcrypt from 'bcryptjs'
import { ROLES, ROLE_VALUES } from '../constants/enums.js'
import { User } from '../models/User.js'
import { AppError, asyncHandler } from '../utils/errors.js'
import { sendSuccess } from '../utils/apiResponse.js'
import {
  assertRequiredString,
  assertValidObjectId,
  escapeRegex,
  validateOptionalEmail,
} from '../validators/common.js'

const BCRYPT_ROUNDS = 10

async function validateManagerReference(managerId, targetUserId = null) {
  if (!managerId) return null
  assertValidObjectId(managerId, 'managerId')
  if (targetUserId && String(managerId) === String(targetUserId)) {
    throw new AppError('A user cannot be their own manager.', 400)
  }
  const manager = await User.findById(managerId).select('role isActive')
  if (!manager || !manager.isActive || manager.role !== ROLES.SALES_MANAGER) {
    throw new AppError('managerId must reference an active Sales Manager.', 400)
  }
  return manager._id
}

export const listUsers = asyncHandler(async (req, res) => {
  const filter = {}
  if (req.user.role === ROLES.SALES_MANAGER) {
    filter.role = ROLES.SALES_REPRESENTATIVE
  } else if (req.query.role && ROLE_VALUES.includes(req.query.role)) {
    filter.role = req.query.role
  }

  if (req.query.isActive === 'true') filter.isActive = true
  if (req.query.isActive === 'false') filter.isActive = false

  if (typeof req.query.search === 'string' && req.query.search.trim()) {
    const regex = new RegExp(escapeRegex(req.query.search.trim()), 'i')
    filter.$or = [{ name: regex }, { email: regex }]
  }

  const users = await User.find(filter)
    .populate('managerId', 'name email')
    .sort({ createdAt: -1 })
    .lean()

  return sendSuccess(res, { data: { users } })
})

export const createUser = asyncHandler(async (req, res) => {
  const name = assertRequiredString(req.body.name, 'Name')
  const email = validateOptionalEmail(req.body.email, 'Email')
  if (!email) throw new AppError('Valid email is required.', 400)

  const password = req.body.password
  if (typeof password !== 'string' || password.length < 8) {
    throw new AppError('Password must be at least 8 characters long.', 400)
  }

  const role = assertRequiredString(req.body.role, 'Role')
  if (!ROLE_VALUES.includes(role)) {
    throw new AppError(`Invalid role. Allowed values: ${ROLE_VALUES.join(', ')}.`, 400)
  }

  const existing = await User.findOne({ email }).select('_id')
  if (existing) {
    throw new AppError('A user with this email already exists.', 409)
  }

  const managerId = await validateManagerReference(req.body.managerId)
  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS)

  const user = await User.create({
    name,
    email,
    passwordHash,
    role,
    isActive: req.body.isActive !== undefined ? Boolean(req.body.isActive) : true,
    managerId,
  })

  return sendSuccess(res, {
    statusCode: 201,
    message: 'User created successfully.',
    data: { user: user.toJSON() },
  })
})

export const updateUser = asyncHandler(async (req, res) => {
  const userId = assertValidObjectId(req.params.id, 'user ID')
  const target = await User.findById(userId).select('+tokenVersion')
  if (!target) {
    throw new AppError('User not found.', 404)
  }

  if (req.user.role === ROLES.SALES_MANAGER) {
    if (target.role !== ROLES.SALES_REPRESENTATIVE) {
      throw new AppError('Sales Managers can only manage Sales Representatives.', 403)
    }
    if (req.body.managerId !== undefined) {
      target.managerId = await validateManagerReference(req.body.managerId, target._id)
    }
    if (req.body.isActive !== undefined) {
      target.isActive = Boolean(req.body.isActive)
      if (!target.isActive) target.tokenVersion = (target.tokenVersion ?? 0) + 1
    }
  } else {
    if (req.body.name !== undefined) {
      target.name = assertRequiredString(req.body.name, 'Name')
    }
    if (req.body.role !== undefined) {
      if (!ROLE_VALUES.includes(req.body.role)) {
        throw new AppError('Invalid role.', 400)
      }
      target.role = req.body.role
    }
    if (req.body.isActive !== undefined) {
      if (String(target._id) === String(req.user._id) && !req.body.isActive) {
        throw new AppError('You cannot deactivate your own account.', 400)
      }
      target.isActive = Boolean(req.body.isActive)
      if (!target.isActive) target.tokenVersion = (target.tokenVersion ?? 0) + 1
    }
    if (req.body.managerId !== undefined) {
      target.managerId = await validateManagerReference(req.body.managerId, target._id)
    }
  }

  await target.save()
  return sendSuccess(res, {
    message: 'User updated successfully.',
    data: { user: target.toJSON() },
  })
})

export const deactivateUser = asyncHandler(async (req, res) => {
  const userId = assertValidObjectId(req.params.id, 'user ID')
  if (String(userId) === String(req.user._id)) {
    throw new AppError('You cannot deactivate your own account.', 400)
  }

  const user = await User.findById(userId).select('+tokenVersion')
  if (!user) {
    throw new AppError('User not found.', 404)
  }

  user.isActive = false
  user.tokenVersion = (user.tokenVersion ?? 0) + 1
  await user.save()

  return sendSuccess(res, {
    message: 'User deactivated successfully.',
    data: { user: user.toJSON() },
  })
})

