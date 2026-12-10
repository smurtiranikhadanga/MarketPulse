import bcrypt from 'bcryptjs'
import { AppError } from './errors.js'

export const BCRYPT_ROUNDS = 10
export const MIN_PASSWORD_LENGTH = 8

/**
 * Validates plaintext password length without exposing the password value.
 */
export function validatePasswordStrength(password, label = 'Password') {
  if (typeof password !== 'string' || password.length < MIN_PASSWORD_LENGTH) {
    throw new AppError(`${label} must be at least ${MIN_PASSWORD_LENGTH} characters long.`, 400)
  }
  return password
}

export function hashPassword(password) {
  return bcrypt.hash(password, BCRYPT_ROUNDS)
}

export function verifyPassword(password, passwordHash) {
  return bcrypt.compare(password, passwordHash)
}
