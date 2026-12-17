import { AppError } from '../errors/AppError.js'

export function formatZodIssues(error) {
  return error.issues.map((issue) => ({
    field: issue.path.length > 0 ? issue.path.map(String).join('.') : 'body',
    message: issue.message,
  }))
}

function validationError(error) {
  return new AppError(422, 'VALIDATION_ERROR', 'Validation failed', formatZodIssues(error))
}

export function validate(schema) {
  return (req, res, next) => {
    const result = schema.safeParse(req.body)

    if (!result.success) {
      return next(validationError(result.error))
    }

    req.body = result.data
    next()
  }
}

export function validateQuery(schema) {
  return (req, res, next) => {
    const result = schema.safeParse(req.query)

    if (!result.success) {
      return next(validationError(result.error))
    }

    req.validatedQuery = result.data
    next()
  }
}
