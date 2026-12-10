import mongoose from 'mongoose'
import { AppError } from '../utils/errors.js'

export function assertValidObjectId(value, label = 'ID') {
  if (!value || !mongoose.isValidObjectId(value)) {
    throw new AppError(`Invalid ${label}.`, 400)
  }
  return value
}

export function assertRequiredString(value, label) {
  if (typeof value !== 'string' || !value.trim()) {
    throw new AppError(`${label} is required.`, 400)
  }
  return value.trim()
}

export function parseOptionalString(value) {
  if (value === undefined) return undefined
  if (value === null || value === '') return undefined
  if (typeof value !== 'string') {
    throw new AppError('Expected a text value.', 400)
  }
  const trimmed = value.trim()
  return trimmed === '' ? undefined : trimmed
}

export function validateOptionalEmail(value, label = 'Email') {
  const email = parseOptionalString(value)?.toLowerCase()
  if (!email) return undefined
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new AppError(`${label} must be a valid email address.`, 400)
  }
  return email
}

export function validateOptionalUrl(value, label = 'Website') {
  const url = parseOptionalString(value)
  if (!url) return undefined
  try {
    const parsed = new URL(url)
    if (!['http:', 'https:'].includes(parsed.protocol)) {
      throw new Error('Unsupported protocol')
    }
    return url
  } catch {
    throw new AppError(`${label} must be a valid http or https URL.`, 400)
  }
}

export function parsePagination(query = {}, { defaultLimit = 20, maxLimit = 100 } = {}) {
  const page = Math.max(1, Number.parseInt(query.page, 10) || 1)
  const rawLimit = Number.parseInt(query.limit, 10) || defaultLimit
  const limit = Math.min(maxLimit, Math.max(1, rawLimit))
  const skip = (page - 1) * limit
  return { page, limit, skip }
}

export function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

