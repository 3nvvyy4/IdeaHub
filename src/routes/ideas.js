import { Router } from 'express'
import { optionalAuth } from '../middleware/optionalAuth.js'
import { requireAuth } from '../middleware/requireAuth.js'
import { validate, validateQuery } from '../middleware/validate.js'
import {
  createIdeaSchema,
  publicFeedQuerySchema,
  updateIdeaSchema,
} from '../schemas/idea.schemas.js'
import * as ideaService from '../services/ideaService.js'
import { parseId } from '../utils/parseId.js'

export const ideasRouter = Router()

ideasRouter.get('/', optionalAuth, validateQuery(publicFeedQuerySchema), async (req, res) => {
  const { ideas, meta } = await ideaService.listPublicIdeas(req.user?.id ?? null, req.validatedQuery)
  res.json({ data: ideas, meta })
})

ideasRouter.get('/:id', optionalAuth, async (req, res) => {
  const ideaId = parseId(req.params.id, 'Idea ID')
  const idea = await ideaService.getIdeaDetails(req.user ?? null, ideaId)
  res.json({ data: idea })
})

ideasRouter.post('/', requireAuth, validate(createIdeaSchema), async (req, res) => {
  const idea = await ideaService.createIdea(req.user.id, req.body)
  res.status(201).json({ data: idea })
})

ideasRouter.patch('/:id', requireAuth, validate(updateIdeaSchema), async (req, res) => {
  const ideaId = parseId(req.params.id, 'Idea ID')
  const idea = await ideaService.updateIdea(req.user, ideaId, req.body)
  res.json({ data: idea })
})

ideasRouter.delete('/:id', requireAuth, async (req, res) => {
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
