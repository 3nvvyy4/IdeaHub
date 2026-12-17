import { config } from '../config.js'
import { destroySession } from '../db/session.js'
import { AppError } from '../errors/AppError.js'
import { getSafeUserById } from '../services/userService.js'

export async function requireAuth(req, res, next) {
  const userId = req.session?.userId

  if (!Number.isInteger(userId)) {
    return next(new AppError(401, 'UNAUTHENTICATED', 'Authentication required'))
  }

  const user = await getSafeUserById(userId)

  if (!user) {
    await destroySession(req)
    res.clearCookie(config.sessionCookieName, config.clearSessionCookieOptions)
    return next(new AppError(401, 'UNAUTHENTICATED', 'Authentication required'))
  }

  req.user = user
  next()
}
