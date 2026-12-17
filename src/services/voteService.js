import { prisma } from '../db/prisma.js'
import { AppError } from '../errors/AppError.js'
import { buildIdeaSelect, serializeIdea } from './ideaService.js'

function ideaNotFoundError() {
  return new AppError(404, 'IDEA_NOT_FOUND', 'Idea not found')
}

async function getVisibleIdea(tx, ideaId, user) {
  const idea = await tx.idea.findUnique({
    where: { id: ideaId },
    select: { id: true, userId: true, status: true },
  })

  if (!idea) {
    throw ideaNotFoundError()
  }

  if (idea.status !== 'approved' && user.role !== 'admin' && user.id !== idea.userId) {
    throw ideaNotFoundError()
  }

  return idea
}

async function getSerializedIdea(tx, ideaId, userId) {
  const idea = await tx.idea.findUnique({
    where: { id: ideaId },
    select: buildIdeaSelect(userId),
  })

  if (!idea) {
    throw ideaNotFoundError()
  }

  return serializeIdea(idea)
}

export async function addVote(user, ideaId) {
  return prisma.$transaction(async (tx) => {
    const idea = await getVisibleIdea(tx, ideaId, user)

    if (idea.status !== 'approved') {
      throw new AppError(409, 'IDEA_NOT_APPROVED', 'Only approved ideas can receive votes')
    }

    // The unique (user_id, idea_id) constraint plus ON CONFLICT DO NOTHING makes
    // repeated or concurrent votes idempotent and leaves exactly one row.
    await tx.vote.createMany({
      data: [{ userId: user.id, ideaId }],
      skipDuplicates: true,
    })

    return getSerializedIdea(tx, ideaId, user.id)
  })
}

export async function removeVote(user, ideaId) {
  return prisma.$transaction(async (tx) => {
    const idea = await getVisibleIdea(tx, ideaId, user)

    if (idea.status !== 'approved') {
      throw new AppError(409, 'IDEA_NOT_APPROVED', 'Only approved ideas can have votes withdrawn')
    }

    await tx.vote.deleteMany({
      where: { userId: user.id, ideaId },
    })

    return getSerializedIdea(tx, ideaId, user.id)
  })
}
