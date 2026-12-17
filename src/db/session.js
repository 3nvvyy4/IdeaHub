import pg from 'pg'
import session from 'express-session'
import connectPgSimple from 'connect-pg-simple'
import { config } from '../config.js'

const { Pool } = pg
const PgSession = connectPgSimple(session)

export const pgPool = new Pool({ connectionString: process.env.DATABASE_URL })

pgPool.on('error', (error) => {
  console.error('PostgreSQL pool error:', error.message)
})

export const sessionStore = new PgSession({
  pool: pgPool,
  tableName: 'session',
  schemaName: 'public',
  createTableIfMissing: true,
  pruneSessionInterval: 15 * 60,
})

export const sessionMiddleware = session({
  store: sessionStore,
  secret: config.sessionSecret,
  name: config.sessionCookieName,
  resave: false,
  saveUninitialized: false,
  proxy: config.isProduction,
  cookie: config.sessionCookieOptions,
})

function regenerateSession(req) {
  return new Promise((resolve, reject) => {
    req.session.regenerate((error) => {
      if (error) {
        reject(error)
        return
      }

      resolve()
    })
  })
}

function saveSession(req) {
  return new Promise((resolve, reject) => {
    req.session.save((error) => {
      if (error) {
        reject(error)
        return
      }

      resolve()
    })
  })
}

export function destroySession(req) {
  return new Promise((resolve, reject) => {
    if (!req.session) {
      resolve()
      return
    }

    req.session.destroy((error) => {
      if (error) {
        reject(error)
        return
      }

      resolve()
    })
  })
}

export async function establishSession(req, userId) {
  await regenerateSession(req)
  req.session.userId = userId
  await saveSession(req)
}
