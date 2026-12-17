import 'dotenv/config'
import { spawnSync } from 'node:child_process'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import pg from 'pg'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const TEST_DB_SUFFIX = /_test$/i

function requireTestDatabaseUrl() {
  const testUrl = process.env.DATABASE_URL_TEST?.trim()
  const devUrl = process.env.DATABASE_URL?.trim()

  if (!testUrl) {
    throw new Error('DATABASE_URL_TEST must be set in .env before running the tests.')
  }

  if (!devUrl) {
    throw new Error('DATABASE_URL must be set in .env (the tests only connect to DATABASE_URL_TEST).')
  }

  const parsedTest = new URL(testUrl)
  const parsedDev = new URL(devUrl)
  const testDatabase = decodeURIComponent(parsedTest.pathname.replace(/^\//, ''))
  const devDatabase = decodeURIComponent(parsedDev.pathname.replace(/^\//, ''))

  if (!testDatabase || !TEST_DB_SUFFIX.test(testDatabase)) {
    throw new Error(
      `Refusing to reset "${testDatabase}": DATABASE_URL_TEST must use a database name ending in "_test".`,
    )
  }

  if (
    testDatabase.toLowerCase() === devDatabase.toLowerCase() ||
    testUrl === devUrl
  ) {
    throw new Error('Refusing to run tests: DATABASE_URL_TEST must not point to the development database.')
  }

  return { testUrl, parsedTest, testDatabase }
}

async function ensureDatabaseExists(parsedTest, databaseName) {
  const maintenanceUrl = new URL(parsedTest.toString())
  maintenanceUrl.pathname = '/postgres'
  maintenanceUrl.search = ''

  const client = new pg.Client({ connectionString: maintenanceUrl.toString() })
  await client.connect()

  try {
    const existing = await client.query('SELECT 1 FROM pg_database WHERE datname = $1', [databaseName])

    if (existing.rowCount === 0) {
      const quotedName = `"${databaseName.replaceAll('"', '""')}"`
      await client.query(`CREATE DATABASE ${quotedName}`)
      console.log(`Created test database "${databaseName}".`)
    }
  } finally {
    await client.end()
  }
}

function resetTestDatabase(testUrl) {
  const prismaCli = path.join(ROOT, 'node_modules', 'prisma', 'build', 'index.js')
  const result = spawnSync(
    process.execPath,
    [prismaCli, 'migrate', 'reset', '--force', '--skip-seed', '--skip-generate'],
    {
      cwd: ROOT,
      env: { ...process.env, DATABASE_URL: testUrl },
      encoding: 'utf8',
    },
  )

  if (result.status !== 0) {
    const output = [result.stdout, result.stderr].filter(Boolean).join('\n')
    throw new Error(`Failed to reset the test database.\n${output}`)
  }
}

export default async function setup() {
  const { testUrl, parsedTest, testDatabase } = requireTestDatabaseUrl()
  await ensureDatabaseExists(parsedTest, testDatabase)
  resetTestDatabase(testUrl)
}
