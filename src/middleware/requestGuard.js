import { config } from '../config.js'
import { AppError } from '../errors/AppError.js'

const UNSAFE_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE'])

function hasRequestBody(req) {
  if (req.headers['transfer-encoding'] !== undefined) {
    return true
  }

  const rawLength = req.headers['content-length']

  if (rawLength === undefined) {
    return false
  }

  const length = Number(rawLength)
  return Number.isFinite(length) && length > 0
}

function isJsonContentType(value) {
  if (typeof value !== 'string') {
    return false
  }

  const [mediaType] = value.split(';', 1)
  return mediaType.trim().toLowerCase() === 'application/json'
}

export function requestGuard(req, res, next) {
  if (!UNSAFE_METHODS.has(req.method)) {
    return next()
  }

  const origin = req.get('origin')

  if (origin && !config.corsOrigins.includes(origin)) {
    return next(new AppError(403, 'FORBIDDEN', 'Origin is not allowed'))
  }

  if (hasRequestBody(req) && !isJsonContentType(req.get('content-type'))) {
    return next(
      new AppError(
        415,
        'UNSUPPORTED_MEDIA_TYPE',
        'Requests with a body must use Content-Type: application/json',
      ),
    )
  }

  next()
}
