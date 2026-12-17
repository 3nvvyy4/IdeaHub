import { AppError } from './AppError.js'

function getConstraintTarget(error) {
  const target = error.meta?.target

  if (Array.isArray(target)) {
    return target.map(String)
  }

  if (typeof target === 'string') {
    return [target]
  }

  return []
}

export function mapPrismaError(error) {
  if (error?.code !== 'P2002') {
    return null
  }

  const target = getConstraintTarget(error).map((field) => field.toLowerCase())

  if (target.some((field) => field.includes('email'))) {
    return new AppError(409, 'EMAIL_IN_USE', 'Email is already registered')
  }

  if (target.some((field) => field.includes('username'))) {
    return new AppError(409, 'USERNAME_TAKEN', 'Username is already taken')
  }

  return new AppError(409, 'CONFLICT', 'A record with these values already exists')
}
