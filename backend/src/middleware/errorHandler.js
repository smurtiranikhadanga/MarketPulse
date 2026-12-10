import mongoose from 'mongoose'
import { env } from '../config/env.js'

export function notFoundHandler(req, res) {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  })
}

export function errorHandler(err, _req, res, _next) {
  let statusCode = err.statusCode || 500
  let message = err.message || 'Internal server error'
  let details = err.details

  if (err instanceof mongoose.Error.ValidationError) {
    statusCode = 400
    message = 'Validation failed.'
    details = Object.values(err.errors).map((item) => ({
      field: item.path,
      message: item.message,
    }))
  } else if (err instanceof mongoose.Error.CastError) {
    statusCode = 400
    message = `Invalid identifier for ${err.path}.`
  } else if (err.code === 11000) {
    statusCode = 409
    const duplicateFields = Object.keys(err.keyPattern || {})
    message = duplicateFields.length > 0
      ? `Duplicate value for ${duplicateFields.join(', ')}.`
      : 'Duplicate record already exists.'
  } else if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
    statusCode = 401
    message = 'Invalid or expired authentication token.'
  }

  if (statusCode >= 500 && env.isProduction) {
    message = 'An unexpected server error occurred.'
    details = undefined
  }

  const payload = { success: false, message }
  if (details !== undefined) {
    payload.details = details
  }

  res.status(statusCode).json(payload)
}

