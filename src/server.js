import 'dotenv/config'
import { app } from './app.js'
import { prisma } from './db/prisma.js'

const port = Number.parseInt(process.env.PORT ?? '3000', 10)

const server = app.listen(port, () => {
  console.log(`IdeaHub API listening on http://localhost:${port}`)
})

function shutdown(signal) {
  console.log(`${signal} received, shutting down`)

  server.close(async () => {
    await prisma.$disconnect()
    process.exit(0)
  })
}

process.on('SIGINT', () => shutdown('SIGINT'))
process.on('SIGTERM', () => shutdown('SIGTERM'))
