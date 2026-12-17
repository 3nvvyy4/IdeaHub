import { config } from '../config.js'
import { destroySession } from '../db/session.js'
import { getSafeUserById } from '../services/userService.js'

export async function optionalAuth(req, res, next) {
  const userId = req.session?.userId

  if (!Number.isInteger(userId)) {
    return next()
  }

  const user = await getSafeUserById(userId)

  if (!user) {
    await destroySession(req)
    res.clearCookie(config.sessionCookieName, config.clearSessionCookieOptions)
    return next()
  }

  req.user = user
  next()
}
