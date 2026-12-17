import { prisma } from '../db/prisma.js'
import { AppError } from '../errors/AppError.js'

const COMMENT_AUTHOR_SELECT = Object.freeze({
  id: true,
  username: true,
  fullName: true,
  avatarUrl: true,
})

const COMMENT_SELECT = Object.freeze({
  id: true,
  ideaId: true,
  content: true,
  isHidden: true,
  createdAt: true,
  updatedAt: true,
  user: { select: COMMENT_AUTHOR_SELECT },
})

function serializeComment(comment) {
  return {
    id: comment.id,
    ideaId: comment.ideaId,
    content: comment.content,
    isHidden: comment.isHidden,
    author: comment.user,
    createdAt: comment.createdAt,
    updatedAt: comment.updatedAt,
  }
}

function ideaNotFoundError() {
  return new AppError(404, 'IDEA_NOT_FOUND', 'Idea not found')
}

function commentNotFoundError() {
  return new AppError(404, 'COMMENT_NOT_FOUND', 'Comment not found')
}

async function getVisibleIdea(client, ideaId, requester) {
  const idea = await client.idea.findUnique({
    where: { id: ideaId },
    select: { id: true, userId: true, status: true },
  })

  if (!idea) {
    throw ideaNotFoundError()
  }

  if (idea.status !== 'approved') {
    const isAdmin = requester?.role === 'admin'
    const isAuthor = requester?.id === idea.userId

    if (!isAdmin && !isAuthor) {
      throw ideaNotFoundError()
    }
  }

  return idea
}

async function getCommentForAccess(tx, commentId) {
  const comment = await tx.comment.findUnique({
    where: { id: commentId },
    select: {
      id: true,
      userId: true,
      isHidden: true,
      idea: {
        select: {
          userId: true,
          status: true,
        },
      },
    },
  })

  if (!comment) {
    throw commentNotFoundError()
  }

  return comment
}

function assertCommentAccessible(user, comment) {
  const isAdmin = user.role === 'admin'
  const isIdeaAuthor = user.id === comment.idea.userId
  const isCommentAuthor = user.id === comment.userId

  if (
    comment.idea.status !== 'approved' &&
    !isAdmin &&
    !isIdeaAuthor &&
    !isCommentAuthor
  ) {
    throw commentNotFoundError()
  }

  if (comment.isHidden && !isAdmin && !isCommentAuthor) {
    throw commentNotFoundError()
  }
}

export async function listComments(requester, ideaId) {
  await getVisibleIdea(prisma, ideaId, requester)

  const comments = await prisma.comment.findMany({
    where: { ideaId, isHidden: false },
    orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
    select: COMMENT_SELECT,
  })

  return comments.map(serializeComment)
}

export async function createComment(user, ideaId, content) {
  return prisma.$transaction(async (tx) => {
    const idea = await getVisibleIdea(tx, ideaId, user)

    if (idea.status !== 'approved') {
      throw new AppError(409, 'IDEA_NOT_APPROVED', 'Only approved ideas can receive comments')
    }

    const comment = await tx.comment.create({
      data: {
        ideaId,
        userId: user.id,
        content: content.trim(),
      },
      select: COMMENT_SELECT,
    })

    return serializeComment(comment)
  })
}

export async function updateComment(user, commentId, content) {
  return prisma.$transaction(async (tx) => {
    const existing = await getCommentForAccess(tx, commentId)
    assertCommentAccessible(user, existing)

    if (existing.userId !== user.id) {
      throw new AppError(403, 'FORBIDDEN', 'You can only edit your own comments')
    }

    const updated = await tx.comment.update({
      where: { id: commentId },
      data: { content: content.trim() },
      select: COMMENT_SELECT,
    })

    return serializeComment(updated)
  })
}

export async function deleteComment(user, commentId) {
  return prisma.$transaction(async (tx) => {
    const existing = await getCommentForAccess(tx, commentId)
    assertCommentAccessible(user, existing)

    if (user.role !== 'admin' && existing.userId !== user.id) {
      throw new AppError(403, 'FORBIDDEN', 'You can only delete your own comments')
    }

    await tx.comment.delete({ where: { id: commentId } })

    return { message: 'Comment deleted' }
  })
}

export async function setCommentVisibility(commentId, isHidden) {
  return prisma.$transaction(async (tx) => {
    const existing = await tx.comment.findUnique({
      where: { id: commentId },
      select: { id: true },
    })

    if (!existing) {
      throw commentNotFoundError()
    }

    const updated = await tx.comment.update({
      where: { id: commentId },
      data: { isHidden },
      select: COMMENT_SELECT,
    })

    return serializeComment(updated)
  })
}
