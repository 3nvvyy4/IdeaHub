import { prisma } from '../db/prisma.js'
import { AppError } from '../errors/AppError.js'
import { buildIdeaSelect, serializeIdea } from './ideaService.js'

function ideaNotFoundError() {
  return new AppError(404, 'IDEA_NOT_FOUND', 'Idea not found')
}

function invalidTransitionError(message) {
  return new AppError(409, 'INVALID_STATUS_TRANSITION', message)
}

async function getIdeaState(tx, ideaId) {
  const idea = await tx.idea.findUnique({
    where: { id: ideaId },
    select: { id: true, status: true, isFeatured: true },
  })

  if (!idea) {
    throw ideaNotFoundError()
  }

  return idea
}

async function getSerializedIdea(tx, ideaId, adminId) {
  const idea = await tx.idea.findUnique({
    where: { id: ideaId },
    select: buildIdeaSelect(adminId),
  })

  if (!idea) {
    throw ideaNotFoundError()
  }

  return serializeIdea(idea)
}

export async function listIdeasForAdmin(adminId, { status = 'pending' } = {}) {
  const ideas = await prisma.idea.findMany({
    where: { status },
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    select: buildIdeaSelect(adminId),
  })

  return ideas.map(serializeIdea)
}

export async function approveIdea(adminId, ideaId) {
  return prisma.$transaction(async (tx) => {
    const idea = await getIdeaState(tx, ideaId)

    if (idea.status !== 'pending') {
      throw invalidTransitionError('Only pending ideas can be approved')
    }

    const now = new Date()

    await tx.idea.update({
      where: { id: ideaId },
      data: {
        status: 'approved',
        isFeatured: false,
        rejectionReason: null,
        publishedAt: now,
        reviewedBy: adminId,
        reviewedAt: now,
      },
    })

    return getSerializedIdea(tx, ideaId, adminId)
  })
}

export async function rejectIdea(adminId, ideaId, reason) {
  const normalizedReason = typeof reason === 'string' ? reason.trim() : ''

  if (!normalizedReason) {
    throw new AppError(422, 'VALIDATION_ERROR', 'Rejection reason is required')
  }

  return prisma.$transaction(async (tx) => {
    const idea = await getIdeaState(tx, ideaId)

    if (idea.status !== 'pending') {
      throw invalidTransitionError('Only pending ideas can be rejected')
    }

    const now = new Date()

    await tx.idea.update({
      where: { id: ideaId },
      data: {
        status: 'rejected',
        isFeatured: false,
        rejectionReason: normalizedReason,
        publishedAt: null,
        reviewedBy: adminId,
        reviewedAt: now,
      },
    })

    return getSerializedIdea(tx, ideaId, adminId)
  })
}

export async function pinIdea(adminId, ideaId) {
  return prisma.$transaction(async (tx) => {
    const idea = await getIdeaState(tx, ideaId)

    if (idea.status !== 'approved') {
      throw new AppError(409, 'IDEA_NOT_APPROVED', 'Only approved ideas can be pinned')
    }

    if (!idea.isFeatured) {
      await tx.idea.update({
        where: { id: ideaId },
        data: { isFeatured: true },
      })
    }

    return getSerializedIdea(tx, ideaId, adminId)
  })
}

export async function unpinIdea(adminId, ideaId) {
  return prisma.$transaction(async (tx) => {
    const idea = await getIdeaState(tx, ideaId)

    if (idea.isFeatured) {
      await tx.idea.update({
        where: { id: ideaId },
        data: { isFeatured: false },
      })
    }

    return getSerializedIdea(tx, ideaId, adminId)
  })
}

export async function archiveIdea(adminId, ideaId) {
  return prisma.$transaction(async (tx) => {
    const idea = await getIdeaState(tx, ideaId)

    if (idea.status !== 'approved') {
      throw invalidTransitionError('Only approved ideas can be archived')
    }

    const now = new Date()

    await tx.idea.update({
      where: { id: ideaId },
      data: {
        status: 'archived',
        isFeatured: false,
        rejectionReason: null,
        publishedAt: null,
        reviewedBy: adminId,
        reviewedAt: now,
      },
    })

    return getSerializedIdea(tx, ideaId, adminId)
  })
}

export async function restoreIdea(adminId, ideaId) {
  return prisma.$transaction(async (tx) => {
    const idea = await getIdeaState(tx, ideaId)

    if (idea.status !== 'archived') {
      throw invalidTransitionError('Only archived ideas can be restored')
    }

    const now = new Date()

    await tx.idea.update({
      where: { id: ideaId },
      data: {
        status: 'approved',
        isFeatured: false,
        rejectionReason: null,
        publishedAt: now,
        reviewedBy: adminId,
        reviewedAt: now,
      },
    })

    return getSerializedIdea(tx, ideaId, adminId)
  })
}
