import { ZodError } from 'zod'
import { AppError } from '../errors/AppError.js'
import { mapPrismaError } from '../errors/prismaErrors.js'
import { formatZodIssues } from './validate.js'

function sendError(res, status, code, message, details) {
  const error = { code, message }

  if (details !== undefined) {
    error.details = details
  }

  res.status(status).json({ error })
}

export function notFoundHandler(req, res) {
  sendError(res, 404, 'NOT_FOUND', 'Route not found')
}

function getKnownError(err) {
  if (err instanceof AppError) {
    return err
  }

  const prismaError = mapPrismaError(err)

  if (prismaError) {
    return prismaError
  }

  if (err instanceof ZodError) {
    return new AppError(422, 'VALIDATION_ERROR', 'Validation failed', formatZodIssues(err))
  }

  if (err?.type === 'entity.parse.failed') {
    return new AppError(400, 'INVALID_JSON', 'Request body must be valid JSON')
  }

  if (err?.type === 'entity.too.large') {
    return new AppError(413, 'PAYLOAD_TOO_LARGE', 'Request body is too large')
  }

  if (err?.type === 'charset.unsupported' || err?.type === 'encoding.unsupported') {
    return new AppError(415, 'UNSUPPORTED_MEDIA_TYPE', 'Unsupported request body encoding')
  }

  return null
}

export function errorHandler(err, req, res, next) {
  if (res.headersSent) {
    return next(err)
  }

  const knownError = getKnownError(err)

  if (knownError) {
    return sendError(
      res,
      knownError.status,
      knownError.code,
      knownError.message,
      knownError.details,
    )
  }

  const status =
    Number.isInteger(err?.status) && err.status >= 400 && err.status < 600 ? err.status : 500

  if (status >= 500) {
    console.error(err)
    return sendError(res, 500, 'INTERNAL_ERROR', 'Internal server error')
  }

  const code = typeof err.code === 'string' ? err.code : 'REQUEST_ERROR'
  sendError(res, status, code, err.message || 'Request failed')
}
