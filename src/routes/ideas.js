import { Router } from 'express'
import { requireAuth } from '../middleware/requireAuth.js'
import { validate } from '../middleware/validate.js'
import { createIdeaSchema, updateIdeaSchema } from '../schemas/idea.schemas.js'
import * as ideaService from '../services/ideaService.js'
import { parseId } from '../utils/parseId.js'

export const ideasRouter = Router()

ideasRouter.use(requireAuth)

ideasRouter.post('/', validate(createIdeaSchema), async (req, res) => {
  const idea = await ideaService.createIdea(req.user.id, req.body)
  res.status(201).json({ data: idea })
})

ideasRouter.patch('/:id', validate(updateIdeaSchema), async (req, res) => {
  const ideaId = parseId(req.params.id, 'Idea ID')
  const idea = await ideaService.updateIdea(req.user, ideaId, req.body)
  res.json({ data: idea })
})

ideasRouter.delete('/:id', async (req, res) => {
  const ideaId = parseId(req.params.id, 'Idea ID')
  const result = await ideaService.withdrawIdea(req.user, ideaId)
  res.json({ data: result })
})

export const myIdeasRouter = Router()

myIdeasRouter.use(requireAuth)

myIdeasRouter.get('/', async (req, res) => {
  const ideas = await ideaService.listMyIdeas(req.user.id)
  res.json({ data: ideas })
})
