import { ROLE_VALUES } from '../constants/enums.js'
import { AppError } from '../utils/errors.js'

const VALID_ROLES = new Set(ROLE_VALUES)

/**
 * Reusable role-based authorization middleware.
 * Accepts either an array of roles or variadic role arguments.
 * Requires `req.user` (set by `authenticate`); never trusts client-supplied role parameters.
 */
export function authorizeRoles(...rolesInput) {
  const allowedRoles = rolesInput.length === 1 && Array.isArray(rolesInput[0])
    ? rolesInput[0]
    : rolesInput

  if (allowedRoles.length === 0) {
    throw new Error('authorizeRoles requires at least one allowed role.')
  }

  for (const role of allowedRoles) {
    if (typeof role !== 'string' || !VALID_ROLES.has(role)) {
      throw new Error(`authorizeRoles received an invalid role: ${String(role)}`)
    }
  }

  const allowedSet = new Set(allowedRoles)

  return function roleAuthorizationMiddleware(req, _res, next) {
    if (!req.user) {
      return next(new AppError('Authentication required.', 401))
    }

    const userRole = req.user.role
    if (typeof userRole !== 'string' || !VALID_ROLES.has(userRole) || !allowedSet.has(userRole)) {
      return next(new AppError('You do not have permission to perform this action.', 403))
    }

    return next()
  }
}
