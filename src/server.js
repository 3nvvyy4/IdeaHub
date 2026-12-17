import 'dotenv/config'
import { app } from './app.js'
import { config } from './config.js'
import { prisma } from './db/prisma.js'
import { pgPool } from './db/session.js'

const server = app.listen(config.port, () => {
  console.log(`IdeaHub API listening on http://localhost:${config.port}`)
})

let shuttingDown = false

function shutdown(signal) {
  if (shuttingDown) {
    return
  }

  shuttingDown = true
  console.log(`${signal} received, shutting down`)

  server.close(async (error) => {
    try {
      await Promise.all([prisma.$disconnect(), pgPool.end()])
    } catch (cleanupError) {
      console.error('Shutdown cleanup failed:', cleanupError.message)
    }

    if (error) {
      console.error('Server close failed:', error.message)
      process.exit(1)
    }

    process.exit(0)
  })
}

process.on('SIGINT', () => shutdown('SIGINT'))
process.on('SIGTERM', () => shutdown('SIGTERM'))
