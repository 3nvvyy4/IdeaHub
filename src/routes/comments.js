import { Router } from 'express'
import { optionalAuth } from '../middleware/optionalAuth.js'
import { requireAuth } from '../middleware/requireAuth.js'
import { validate } from '../middleware/validate.js'
import { createCommentSchema, updateCommentSchema } from '../schemas/comment.schemas.js'
import * as commentService from '../services/commentService.js'
import { parseId } from '../utils/parseId.js'

export const ideaCommentsRouter = Router()

ideaCommentsRouter.get('/:id/comments', optionalAuth, async (req, res) => {
  const ideaId = parseId(req.params.id, 'Idea ID')
  const comments = await commentService.listComments(req.user ?? null, ideaId)
  res.json({ data: comments })
})

ideaCommentsRouter.post(
  '/:id/comments',
  requireAuth,
  validate(createCommentSchema),
  async (req, res) => {
    const ideaId = parseId(req.params.id, 'Idea ID')
    const comment = await commentService.createComment(req.user, ideaId, req.body.content)
    res.status(201).json({ data: comment })
  },
)

export const commentsRouter = Router()

commentsRouter.patch('/:id', requireAuth, validate(updateCommentSchema), async (req, res) => {
  const commentId = parseId(req.params.id, 'Comment ID')
  const comment = await commentService.updateComment(req.user, commentId, req.body.content)
  res.json({ data: comment })
})

commentsRouter.delete('/:id', requireAuth, async (req, res) => {
  const commentId = parseId(req.params.id, 'Comment ID')
  const result = await commentService.deleteComment(req.user, commentId)
  res.json({ data: result })
})
