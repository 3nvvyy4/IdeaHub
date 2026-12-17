import { AppError } from '../errors/AppError.js'

export function formatZodIssues(error) {
  return error.issues.map((issue) => ({
    field: issue.path.length > 0 ? issue.path.map(String).join('.') : 'body',
    message: issue.message,
  }))
}

export function validate(schema) {
  return (req, res, next) => {
    const result = schema.safeParse(req.body)

    if (!result.success) {
      return next(
        new AppError(422, 'VALIDATION_ERROR', 'Validation failed', formatZodIssues(result.error)),
      )
    }

    req.body = result.data
    next()
  }
}
