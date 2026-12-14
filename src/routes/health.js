import { Router } from 'express'
import { prisma } from '../db/prisma.js'

export const healthRouter = Router()

healthRouter.get('/', async (req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`

    res.json({
      data: {
        status: 'ok',
        database: 'up',
      },
    })
  } catch {
    res.status(503).json({
      error: {
        code: 'DATABASE_UNAVAILABLE',
        message: 'Database is not reachable',
      },
    })
  }
})
