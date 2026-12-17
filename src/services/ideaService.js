import { prisma } from '../db/prisma.js'
import { AppError } from '../errors/AppError.js'

const AUTHOR_SELECT = Object.freeze({
  id: true,
  username: true,
  fullName: true,
  avatarUrl: true,
})

export function buildIdeaSelect(currentUserId) {
  const viewerId = Number.isInteger(currentUserId) ? currentUserId : 0

  return {
    id: true,
    title: true,
    description: true,
    category: true,
    status: true,
    isFeatured: true,
    rejectionReason: true,
    createdAt: true,
    publishedAt: true,
    updatedAt: true,
    reviewedBy: true,
    reviewedAt: true,
    author: { select: AUTHOR_SELECT },
    votes: {
      where: { userId: viewerId },
      select: { id: true },
      take: 1,
    },
    _count: {
      select: {
        votes: true,
        comments: { where: { isHidden: false } },
      },
    },
  }
}

export function serializeIdea(idea) {
  return {
    id: idea.id,
    title: idea.title,
    description: idea.description,
    category: idea.category,
    status: idea.status,
    isFeatured: idea.isFeatured,
    rejectionReason: idea.rejectionReason,
    author: idea.author,
    voteCount: idea._count.votes,
    commentCount: idea._count.comments,
    hasVoted: idea.votes.length > 0,
    createdAt: idea.createdAt,
    updatedAt: idea.updatedAt,
    publishedAt: idea.publishedAt,
    reviewedBy: idea.reviewedBy,
    reviewedAt: idea.reviewedAt,
  }
}

function ideaNotFoundError() {
  return new AppError(404, 'IDEA_NOT_FOUND', 'Idea not found')
}

export async function createIdea(userId, input) {
  const idea = await prisma.idea.create({
    data: {
      userId,
      title: input.title.trim(),
      description: input.description.trim(),
      category: input.category,
      status: 'pending',
      isFeatured: false,
      rejectionReason: null,
      publishedAt: null,
      reviewedBy: null,
      reviewedAt: null,
    },
    select: buildIdeaSelect(userId),
  })

  return serializeIdea(idea)
}

export async function listMyIdeas(userId) {
  const ideas = await prisma.idea.findMany({
    where: { userId },
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    select: buildIdeaSelect(userId),
  })

  return ideas.map(serializeIdea)
}

function canViewNonPublicIdea(requester, idea) {
  return Boolean(
    requester && (requester.role === 'admin' || requester.id === idea.author.id),
  )
}

export async function listPublicIdeas(viewerId, query) {
  const { search, category, sort, page, limit } = query
  const where = { status: 'approved' }

  if (category !== undefined) {
    where.category = category
  }

  if (search) {
    where.OR = [
      { title: { contains: search, mode: 'insensitive' } },
      { description: { contains: search, mode: 'insensitive' } },
    ]
  }

  const orderBy =
    sort === 'recent'
      ? [{ isFeatured: 'desc' }, { publishedAt: 'desc' }, { id: 'desc' }]
      : [
          { isFeatured: 'desc' },
          { votes: { _count: 'desc' } },
          { publishedAt: 'desc' },
          { id: 'desc' },
        ]

  const [total, ideas] = await prisma.$transaction([
    prisma.idea.count({ where }),
    prisma.idea.findMany({
      where,
      orderBy,
      skip: (page - 1) * limit,
      take: limit,
      select: buildIdeaSelect(viewerId),
    }),
  ])

  return {
    ideas: ideas.map(serializeIdea),
    meta: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  }
}

export async function getIdeaDetails(requester, ideaId) {
  const idea = await prisma.idea.findUnique({
    where: { id: ideaId },
    select: buildIdeaSelect(requester?.id),
  })

  if (!idea) {
    throw ideaNotFoundError()
  }

  if (idea.status !== 'approved' && !canViewNonPublicIdea(requester, idea)) {
    throw ideaNotFoundError()
  }

  return serializeIdea(idea)
}

export async function updateIdea(user, ideaId, input) {
  const content = {}

  if (input.title !== undefined) {
    content.title = input.title.trim()
  }

  if (input.description !== undefined) {
    content.description = input.description.trim()
  }

  if (input.category !== undefined) {
    content.category = input.category
  }

  if (Object.keys(content).length === 0) {
    throw new AppError(422, 'VALIDATION_ERROR', 'At least one idea field is required')
  }

  return prisma.$transaction(async (tx) => {
    const existing = await tx.idea.findUnique({
      where: { id: ideaId },
      select: { id: true, userId: true, status: true },
    })

    if (!existing) {
      throw ideaNotFoundError()
    }

    if (existing.userId !== user.id) {
      if (existing.status !== 'approved' && user.role !== 'admin') {
        throw ideaNotFoundError()
      }

      throw new AppError(403, 'FORBIDDEN', 'You can only edit your own ideas')
    }

    if (existing.status === 'archived') {
      throw new AppError(409, 'IDEA_NOT_EDITABLE', 'Archived ideas cannot be edited')
    }

    const updated = await tx.idea.update({
      where: { id: ideaId },
      data: {
        ...content,
        status: 'pending',
        isFeatured: false,
        rejectionReason: null,
        publishedAt: null,
        reviewedBy: null,
        reviewedAt: null,
      },
      select: buildIdeaSelect(user.id),
    })

    return serializeIdea(updated)
  })
}

export async function withdrawIdea(user, ideaId) {
  return prisma.$transaction(async (tx) => {
    const existing = await tx.idea.findUnique({
      where: { id: ideaId },
      select: { id: true, userId: true, status: true },
    })

    if (!existing) {
      throw ideaNotFoundError()
    }

    if (existing.userId !== user.id) {
      if (existing.status !== 'approved' && user.role !== 'admin') {
        throw ideaNotFoundError()
      }

      throw new AppError(403, 'FORBIDDEN', 'You can only withdraw your own ideas')
    }

    await tx.idea.delete({ where: { id: ideaId } })

    return { message: 'Idea withdrawn' }
  })
}
