import { ROLES, ROLE_VALUES } from '../constants/enums.js'
import { User } from '../models/User.js'
import { assertManagedRepresentative, getUserScopeFilter } from '../services/scopeService.js'
import { AppError, asyncHandler } from '../utils/errors.js'
import { sendSuccess } from '../utils/apiResponse.js'
import { hashPassword, validatePasswordStrength } from '../utils/password.js'
import {
  assertRequiredString,
  assertValidObjectId,
  escapeRegex,
  validateOptionalEmail,
} from '../validators/common.js'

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
  if (![ROLES.ADMIN, ROLES.SALES_MANAGER].includes(req.user?.role)) {
    throw new AppError('You do not have permission to list users.', 403)
  }

  const conditions = [getUserScopeFilter(req.user)]
  if (req.user.role === ROLES.ADMIN && req.query.role && ROLE_VALUES.includes(req.query.role)) {
    conditions.push({ role: req.query.role })
  }

  if (req.query.isActive === 'true') conditions.push({ isActive: true })
  if (req.query.isActive === 'false') conditions.push({ isActive: false })

  if (typeof req.query.search === 'string' && req.query.search.trim()) {
    const regex = new RegExp(escapeRegex(req.query.search.trim()), 'i')
    conditions.push({ $or: [{ name: regex }, { email: regex }] })
  }

  const filter = conditions.length === 1 ? conditions[0] : { $and: conditions }

  const users = await User.find(filter)
    .populate('managerId', 'name email')
    .sort({ createdAt: -1 })
    .lean()

  return sendSuccess(res, { data: { users } })
})

export const createUser = asyncHandler(async (req, res) => {
  if (req.user?.role !== ROLES.ADMIN) {
    throw new AppError('Only Admins can create user accounts.', 403)
  }

  const name = assertRequiredString(req.body.name, 'Name')
  const email = validateOptionalEmail(req.body.email, 'Email')
  if (!email) throw new AppError('Valid email is required.', 400)

  const password = validatePasswordStrength(req.body.password)

  const role = assertRequiredString(req.body.role, 'Role')
  if (!ROLE_VALUES.includes(role)) {
    throw new AppError(`Invalid role. Allowed values: ${ROLE_VALUES.join(', ')}.`, 400)
  }

  if (req.body.managerId && role !== ROLES.SALES_REPRESENTATIVE) {
    throw new AppError('managerId can only be assigned to Sales Representative accounts.', 400)
  }

  let isActive = true
  if (req.body.isActive !== undefined) {
    if (typeof req.body.isActive !== 'boolean') {
      throw new AppError('isActive must be a boolean.', 400)
    }
    isActive = req.body.isActive
  }

  const existing = await User.findOne({ email }).select('_id')
  if (existing) {
    throw new AppError('A user with this email already exists.', 409)
  }

  const managerId = role === ROLES.SALES_REPRESENTATIVE
    ? await validateManagerReference(req.body.managerId)
    : null
  const passwordHash = await hashPassword(password)

  const user = await User.create({
    name,
    email,
    passwordHash,
    role,
    isActive,
    managerId,
  })

  return sendSuccess(res, {
    statusCode: 201,
    message: 'User created successfully.',
    data: { user: user.toJSON() },
  })
})

export const updateUser = asyncHandler(async (req, res) => {
  if (![ROLES.ADMIN, ROLES.SALES_MANAGER].includes(req.user?.role)) {
    throw new AppError('You do not have permission to update users.', 403)
  }

  const userId = assertValidObjectId(req.params.id, 'user ID')

  if (req.user.role === ROLES.SALES_MANAGER) {
    await assertManagedRepresentative(userId, req.user)

    const forbiddenForManager = [
      'role',
      'managerId',
      'email',
      'password',
      'passwordHash',
      'tokenVersion',
      'authProvider',
      'googleSub',
    ]
    if (forbiddenForManager.some((field) => req.body[field] !== undefined)) {
      throw new AppError(
        'Sales Managers cannot modify protected user fields, roles, or manager assignments.',
        403,
      )
    }
  } else {
    const forbiddenSystemFields = ['email', 'password', 'passwordHash', 'tokenVersion', 'authProvider', 'googleSub']
    if (forbiddenSystemFields.some((field) => req.body[field] !== undefined)) {
      throw new AppError('Protected credential or identity fields cannot be modified via this endpoint.', 400)
    }
  }

  const target = await User.findById(userId).select('+tokenVersion')
  if (!target) {
    throw new AppError('User not found.', 404)
  }

  if (req.user.role === ROLES.SALES_MANAGER) {
    if (req.body.name !== undefined) {
      target.name = assertRequiredString(req.body.name, 'Name')
    }
    if (req.body.isActive !== undefined) {
      if (typeof req.body.isActive !== 'boolean') {
        throw new AppError('isActive must be a boolean.', 400)
      }
      target.isActive = req.body.isActive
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
      if (String(target._id) === String(req.user._id) && req.body.role !== target.role) {
        throw new AppError('You cannot change your own role.', 400)
      }
      target.role = req.body.role
      if (target.role !== ROLES.SALES_REPRESENTATIVE) {
        target.managerId = null
      }
    }
    if (req.body.isActive !== undefined) {
      if (typeof req.body.isActive !== 'boolean') {
        throw new AppError('isActive must be a boolean.', 400)
      }
      if (String(target._id) === String(req.user._id) && !req.body.isActive) {
        throw new AppError('You cannot deactivate your own account.', 400)
      }
      target.isActive = req.body.isActive
      if (!target.isActive) target.tokenVersion = (target.tokenVersion ?? 0) + 1
    }
    if (req.body.managerId !== undefined) {
      if (req.body.managerId && target.role !== ROLES.SALES_REPRESENTATIVE) {
        throw new AppError('managerId can only be assigned to Sales Representative accounts.', 400)
      }
      target.managerId = target.role === ROLES.SALES_REPRESENTATIVE
        ? await validateManagerReference(req.body.managerId, target._id)
        : null
    }
  }

  await target.save()
  return sendSuccess(res, {
    message: 'User updated successfully.',
    data: { user: target.toJSON() },
  })
})

export const deactivateUser = asyncHandler(async (req, res) => {
  if (req.user?.role !== ROLES.ADMIN) {
    throw new AppError('Only Admins can deactivate user accounts.', 403)
  }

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

