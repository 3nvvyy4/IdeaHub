import { z } from 'zod'

const contentSchema = z
  .string({ error: 'Comment content is required' })
  .trim()
  .min(1, 'Comment content is required')
  .max(2000, 'Comment must be at most 2000 characters')

export const createCommentSchema = z.object({
  content: contentSchema,
})

export const updateCommentSchema = z.object({
  content: contentSchema,
})

export const moderateCommentSchema = z.object({
  isHidden: z.boolean({ error: 'isHidden must be a boolean' }),
})
