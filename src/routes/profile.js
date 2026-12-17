import { Router } from 'express'
import { requireAuth } from '../middleware/requireAuth.js'
import { validate } from '../middleware/validate.js'
import { updateProfileSchema } from '../schemas/auth.schemas.js'
import * as userService from '../services/userService.js'

export const profileRouter = Router()

profileRouter.use(requireAuth)

profileRouter.get('/', (req, res) => {
  res.json({ data: req.user })
})

profileRouter.patch('/', validate(updateProfileSchema), async (req, res) => {
  const user = await userService.updateProfile(req.user.id, req.body)
  res.json({ data: user })
})
