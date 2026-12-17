import { AppError } from '../errors/AppError.js'

export function requireAdmin(req, res, next) {
  if (!req.user) {
    return next(new AppError(401, 'UNAUTHENTICATED', 'Authentication required'))
  }

  if (req.user.role !== 'admin') {
    return next(new AppError(403, 'FORBIDDEN', 'Admin access required'))
  }

  next()
}
