import { Router } from 'express'
import { config } from '../config.js'
import { destroySession, establishSession } from '../db/session.js'
import { loginLimiter, signupLimiter } from '../middleware/rateLimiters.js'
import { requireAuth } from '../middleware/requireAuth.js'
import { validate } from '../middleware/validate.js'
import { loginSchema, signupSchema } from '../schemas/auth.schemas.js'
import * as authService from '../services/authService.js'

export const authRouter = Router()

authRouter.post('/signup', signupLimiter, validate(signupSchema), async (req, res) => {
  const user = await authService.register(req.body)
  res.status(201).json({ data: user })
})

authRouter.post('/login', loginLimiter, validate(loginSchema), async (req, res) => {
  const user = await authService.authenticate(req.body)
  await establishSession(req, user.id)
  res.json({ data: user })
})

authRouter.post('/logout', async (req, res) => {
  await destroySession(req)
  res.clearCookie(config.sessionCookieName, config.clearSessionCookieOptions)
  res.json({ data: { message: 'Logged out' } })
})

authRouter.get('/me', requireAuth, (req, res) => {
  res.json({ data: req.user })
})
