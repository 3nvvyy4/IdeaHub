import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import { config } from './config.js'
import { sessionMiddleware } from './db/session.js'
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js'
import { requestGuard } from './middleware/requestGuard.js'
import { adminRouter } from './routes/admin.js'
import { authRouter } from './routes/auth.js'
import { commentsRouter, ideaCommentsRouter } from './routes/comments.js'
import { healthRouter } from './routes/health.js'
import { ideasRouter, myIdeasRouter } from './routes/ideas.js'
import { profileRouter } from './routes/profile.js'
import { votesRouter } from './routes/votes.js'

export const app = express()

app.disable('x-powered-by')

if (config.isProduction) {
  app.set('trust proxy', 1)
}

app.use(helmet())
app.use(
  cors({
    origin: config.corsOrigins,
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type'],
  }),
)
app.use(requestGuard)
app.use(express.json())
app.use(sessionMiddleware)

app.use('/api/health', healthRouter)
app.use('/api/auth', authRouter)
app.use('/api/profile', profileRouter)
app.use('/api/ideas', ideasRouter)
app.use('/api/ideas', votesRouter)
app.use('/api/ideas', ideaCommentsRouter)
app.use('/api/comments', commentsRouter)
app.use('/api/me/ideas', myIdeasRouter)
app.use('/api/admin', adminRouter)

app.use(notFoundHandler)
app.use(errorHandler)
