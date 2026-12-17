import { rateLimit } from 'express-rate-limit'
import { config } from '../config.js'
import { AppError } from '../errors/AppError.js'

function createLimiter({ windowMs, limit, message, skipSuccessfulRequests = false }) {
  return rateLimit({
    windowMs,
    limit,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    skipSuccessfulRequests,
    skip: () => config.isTest,
    handler: (req, res, next) => {
      next(new AppError(429, 'TOO_MANY_REQUESTS', message))
    },
  })
}

export const loginLimiter = createLimiter({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  skipSuccessfulRequests: true,
  message: 'Too many login attempts. Please try again later.',
})

export const signupLimiter = createLimiter({
  windowMs: 60 * 60 * 1000,
  limit: 20,
  message: 'Too many signup attempts. Please try again later.',
})
