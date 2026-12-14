export function notFoundHandler(req, res) {
  res.status(404).json({
    error: {
      code: 'NOT_FOUND',
      message: 'Route not found',
    },
  })
}

export function errorHandler(err, req, res, next) {
  if (res.headersSent) {
    return next(err)
  }

  const status = Number.isInteger(err.status) ? err.status : 500
  const isServerError = status >= 500
  const code = isServerError
    ? 'INTERNAL_ERROR'
    : typeof err.code === 'string'
      ? err.code
      : 'REQUEST_ERROR'
  const message = isServerError ? 'Internal server error' : err.message

  if (isServerError) {
    console.error(err)
  }

  res.status(status).json({
    error: {
      code,
      message,
      ...(err.details ? { details: err.details } : {}),
    },
  })
}
