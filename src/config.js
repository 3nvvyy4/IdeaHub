import 'dotenv/config'

const DEFAULT_CORS_ORIGIN = 'http://localhost:5173'
const SESSION_SECRET_MIN_LENGTH = 32
const SESSION_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000
const SESSION_COOKIE_NAME = 'ideahub.sid'

function requireSessionSecret() {
  const secret = process.env.SESSION_SECRET

  if (typeof secret !== 'string' || secret.trim().length < SESSION_SECRET_MIN_LENGTH) {
    throw new Error(
      `SESSION_SECRET must be set and at least ${SESSION_SECRET_MIN_LENGTH} characters long. Update .env (see .env.example) before starting the API.`,
    )
  }

  return secret
}

function parseCorsOrigins(value) {
  const raw = value === undefined || value.trim() === '' ? DEFAULT_CORS_ORIGIN : value
  const entries = raw
    .split(',')
    .map((entry) => entry.trim())
    .filter(Boolean)

  if (entries.length === 0) {
    throw new Error('CORS_ORIGIN must contain at least one allowed origin.')
  }

  const origins = entries.map((entry) => {
    let url

    try {
      url = new URL(entry)
    } catch {
      throw new Error(`CORS_ORIGIN contains an invalid origin: "${entry}".`)
    }

    if (url.protocol !== 'http:' && url.protocol !== 'https:') {
      throw new Error(`CORS_ORIGIN entries must use http:// or https://: "${entry}".`)
    }

    return url.origin
  })

  return [...new Set(origins)]
}

const nodeEnv = process.env.NODE_ENV ?? 'development'
const isProduction = nodeEnv === 'production'
const isTest = nodeEnv === 'test'
const corsOrigins = parseCorsOrigins(process.env.CORS_ORIGIN)
const sessionSecret = requireSessionSecret()

const cookieBaseOptions = {
  httpOnly: true,
  sameSite: 'lax',
  secure: isProduction,
  path: '/',
}

export const config = Object.freeze({
  nodeEnv,
  isProduction,
  isTest,
  port: Number.parseInt(process.env.PORT ?? '3000', 10),
  corsOrigins: Object.freeze(corsOrigins),
  sessionSecret,
  sessionCookieName: SESSION_COOKIE_NAME,
  sessionMaxAgeMs: SESSION_MAX_AGE_MS,
  sessionCookieOptions: Object.freeze({ ...cookieBaseOptions, maxAge: SESSION_MAX_AGE_MS }),
  clearSessionCookieOptions: Object.freeze({ ...cookieBaseOptions }),
})
