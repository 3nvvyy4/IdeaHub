import { hash, verify } from '@node-rs/argon2'
import { prisma } from '../db/prisma.js'
import { AppError } from '../errors/AppError.js'
import { mapPrismaError } from '../errors/prismaErrors.js'
import { SAFE_USER_SELECT, toSafeUser } from './userService.js'

function invalidCredentialsError() {
  return new AppError(401, 'INVALID_CREDENTIALS', 'Invalid credentials')
}

export async function register({ username, email, password }) {
  const normalizedUsername = username.trim().toLowerCase()
  const normalizedEmail = email.trim().toLowerCase()
  const passwordHash = await hash(password)

  try {
    return await prisma.user.create({
      data: {
        username: normalizedUsername,
        email: normalizedEmail,
        passwordHash,
        role: 'member',
      },
      select: SAFE_USER_SELECT,
    })
  } catch (error) {
    const mapped = mapPrismaError(error)

    if (mapped) {
      throw mapped
    }

    throw error
  }
}

export async function authenticate({ identifier, password }) {
  const normalizedIdentifier = identifier.trim().toLowerCase()

  const user = await prisma.user.findFirst({
    where: {
      OR: [{ email: normalizedIdentifier }, { username: normalizedIdentifier }],
    },
    select: {
      ...SAFE_USER_SELECT,
      passwordHash: true,
    },
  })

  if (!user) {
    throw invalidCredentialsError()
  }

  let passwordMatches = false

  try {
    passwordMatches = await verify(user.passwordHash, password)
  } catch {
    passwordMatches = false
  }

  if (!passwordMatches) {
    throw invalidCredentialsError()
  }

  return toSafeUser(user)
}
