import { z } from 'zod'

const titleSchema = z
  .string()
  .trim()
  .min(1, 'Title is required')
  .max(150, 'Title must be at most 150 characters')

const descriptionSchema = z
  .string()
  .trim()
  .min(1, 'Description is required')
  .max(5000, 'Description must be at most 5000 characters')

const categorySchema = z.enum(['Project', 'Event', 'Improvement', 'Other'], {
  error: 'Category must be Project, Event, Improvement, or Other',
})

export const createIdeaSchema = z.object({
  title: titleSchema,
  description: descriptionSchema,
  category: categorySchema,
})

export const updateIdeaSchema = z
  .object({
    title: titleSchema.optional(),
    description: descriptionSchema.optional(),
    category: categorySchema.optional(),
  })
  .refine((data) => Object.values(data).some((value) => value !== undefined), {
    message: 'At least one idea field is required',
  })
