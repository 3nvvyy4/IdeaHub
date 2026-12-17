import { Router } from 'express'
import { requireAdmin } from '../middleware/requireAdmin.js'
import { requireAuth } from '../middleware/requireAuth.js'
import { validate, validateQuery } from '../middleware/validate.js'
import { moderateCommentSchema } from '../schemas/comment.schemas.js'
import { adminIdeaListQuerySchema, rejectIdeaSchema } from '../schemas/idea.schemas.js'
import * as adminService from '../services/adminService.js'
import * as commentService from '../services/commentService.js'
import { parseId } from '../utils/parseId.js'

export const adminRouter = Router()

adminRouter.use(requireAuth, requireAdmin)

adminRouter.get('/ideas', validateQuery(adminIdeaListQuerySchema), async (req, res) => {
  const ideas = await adminService.listIdeasForAdmin(req.user.id, req.validatedQuery)
  res.json({ data: ideas })
})

adminRouter.post('/ideas/:id/approve', async (req, res) => {
  const ideaId = parseId(req.params.id, 'Idea ID')
  const idea = await adminService.approveIdea(req.user.id, ideaId)
  res.json({ data: idea })
})

adminRouter.post('/ideas/:id/reject', validate(rejectIdeaSchema), async (req, res) => {
  const ideaId = parseId(req.params.id, 'Idea ID')
  const idea = await adminService.rejectIdea(req.user.id, ideaId, req.body.reason)
  res.json({ data: idea })
})

adminRouter.post('/ideas/:id/pin', async (req, res) => {
  const ideaId = parseId(req.params.id, 'Idea ID')
  const idea = await adminService.pinIdea(req.user.id, ideaId)
  res.json({ data: idea })
})

adminRouter.post('/ideas/:id/unpin', async (req, res) => {
  const ideaId = parseId(req.params.id, 'Idea ID')
  const idea = await adminService.unpinIdea(req.user.id, ideaId)
  res.json({ data: idea })
})

adminRouter.post('/ideas/:id/archive', async (req, res) => {
  const ideaId = parseId(req.params.id, 'Idea ID')
  const idea = await adminService.archiveIdea(req.user.id, ideaId)
  res.json({ data: idea })
})

adminRouter.post('/ideas/:id/restore', async (req, res) => {
  const ideaId = parseId(req.params.id, 'Idea ID')
  const idea = await adminService.restoreIdea(req.user.id, ideaId)
  res.json({ data: idea })
})

adminRouter.patch('/comments/:id', validate(moderateCommentSchema), async (req, res) => {
  const commentId = parseId(req.params.id, 'Comment ID')
  const comment = await commentService.setCommentVisibility(commentId, req.body.isHidden)
  res.json({ data: comment })
})
