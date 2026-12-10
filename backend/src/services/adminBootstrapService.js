import { ROLES } from '../constants/enums.js'
import { User } from '../models/User.js'
import { AppError } from '../utils/errors.js'
import { hashPassword, validatePasswordStrength } from '../utils/password.js'
import { assertRequiredString, validateOptionalEmail } from '../validators/common.js'

function readBootstrapInputs(overrides = {}) {
  const rawName = overrides.name !== undefined ? overrides.name : process.env.INITIAL_ADMIN_NAME
  const rawEmail = overrides.email !== undefined ? overrides.email : process.env.INITIAL_ADMIN_EMAIL
  const rawPassword = overrides.password !== undefined ? overrides.password : process.env.INITIAL_ADMIN_PASSWORD

  const name = assertRequiredString(rawName, 'INITIAL_ADMIN_NAME')
  const email = validateOptionalEmail(rawEmail, 'INITIAL_ADMIN_EMAIL')
  if (!email) {
    throw new AppError('INITIAL_ADMIN_EMAIL is required and must be a valid email address.', 400)
  }
  const password = validatePasswordStrength(rawPassword, 'INITIAL_ADMIN_PASSWORD')

  return { name, email, password }
}

/**
 * Creates the single initial Admin account from environment credentials.
 * Refuses duplicate Admin creation or conflicting email addresses.
 */
export async function bootstrapInitialAdmin(overrides = {}) {
  const { name, email, password } = readBootstrapInputs(overrides)

  const existingAdmin = await User.findOne({ role: ROLES.ADMIN }).select('_id').lean()
  if (existingAdmin) {
    throw new AppError('An Admin account already exists. Duplicate Admin bootstrap is refused.', 409)
  }

  const existingByEmail = await User.findOne({ email }).select('_id').lean()
  if (existingByEmail) {
    throw new AppError('An account with INITIAL_ADMIN_EMAIL already exists.', 409)
  }

  const passwordHash = await hashPassword(password)

  const admin = await User.create({
    name,
    email,
    passwordHash,
    role: ROLES.ADMIN,
    isActive: true,
  })

  return admin.toJSON()
}
