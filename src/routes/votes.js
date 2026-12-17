import { Router } from 'express'
import { requireAuth } from '../middleware/requireAuth.js'
import * as voteService from '../services/voteService.js'
import { parseId } from '../utils/parseId.js'

export const votesRouter = Router()

votesRouter.put('/:id/vote', requireAuth, async (req, res) => {
  const ideaId = parseId(req.params.id, 'Idea ID')
  const idea = await voteService.addVote(req.user, ideaId)
  res.json({ data: idea })
})

votesRouter.delete('/:id/vote', requireAuth, async (req, res) => {
  const ideaId = parseId(req.params.id, 'Idea ID')
  const idea = await voteService.removeVote(req.user, ideaId)
  res.json({ data: idea })
})
