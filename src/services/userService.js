import { prisma } from '../db/prisma.js'
import { AppError } from '../errors/AppError.js'
import { mapPrismaError } from '../errors/prismaErrors.js'

export const SAFE_USER_SELECT = Object.freeze({
  id: true,
  username: true,
  email: true,
  fullName: true,
  bio: true,
  avatarUrl: true,
  role: true,
  createdAt: true,
})

export function toSafeUser(user) {
  return {
    id: user.id,
    username: user.username,
    email: user.email,
    fullName: user.fullName,
    bio: user.bio,
    avatarUrl: user.avatarUrl,
    role: user.role,
    createdAt: user.createdAt,
  }
}

export async function getSafeUserById(userId) {
  return prisma.user.findUnique({
    where: { id: userId },
    select: SAFE_USER_SELECT,
  })
}

export async function updateProfile(userId, patch) {
  const data = {}

  if (patch.username !== undefined) {
    data.username = patch.username.trim().toLowerCase()
  }

  if (patch.fullName !== undefined) {
    data.fullName = patch.fullName
  }

  if (patch.bio !== undefined) {
    data.bio = patch.bio
  }

  if (patch.avatarUrl !== undefined) {
    data.avatarUrl = patch.avatarUrl
  }

  if (Object.keys(data).length === 0) {
    throw new AppError(422, 'VALIDATION_ERROR', 'At least one profile field is required')
  }

  try {
    return await prisma.user.update({
      where: { id: userId },
      data,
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
