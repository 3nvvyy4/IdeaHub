import 'dotenv/config'
import { defineConfig } from 'vitest/config'

const testDatabaseUrl = process.env.DATABASE_URL_TEST?.trim()

if (!testDatabaseUrl) {
  throw new Error('DATABASE_URL_TEST must be set in .env before running the tests.')
}

export default defineConfig({
  test: {
    environment: 'node',
    fileParallelism: false,
    globalSetup: ['./test/globalSetup.js'],
    env: {
      NODE_ENV: 'test',
      DATABASE_URL: testDatabaseUrl,
    },
  },
})
