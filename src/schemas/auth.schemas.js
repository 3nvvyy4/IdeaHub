import { z } from 'zod'

export const usernameSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(3, 'Username must be at least 3 characters')
  .max(30, 'Username must be at most 30 characters')
  .regex(
    /^[a-z0-9_.-]+$/,
    'Username may contain only letters, numbers, dots, underscores, and hyphens',
  )

const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .max(254, 'Email must be at most 254 characters')
  .pipe(z.email('Enter a valid email address'))

const passwordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .max(128, 'Password must be at most 128 characters')

function nullableTrimmedText(max, label) {
  return z
    .string()
    .trim()
    .max(max, `${label} must be at most ${max} characters`)
    .nullable()
    .transform((value) => (value === '' ? null : value))
}

function isHttpUrl(value) {
  if (!/^https?:\/\//i.test(value)) {
    return false
  }

  try {
    const url = new URL(value)
    return (url.protocol === 'http:' || url.protocol === 'https:') && url.hostname.length > 0
  } catch {
    return false
  }
}

const avatarUrlSchema = z
  .string()
  .trim()
  .max(2048, 'Avatar URL must be at most 2048 characters')
  .refine(isHttpUrl, 'Avatar URL must be a valid http:// or https:// URL')
  .nullable()

export const signupSchema = z.object({
  username: usernameSchema,
  email: emailSchema,
  password: passwordSchema,
})

export const loginSchema = z.object({
  identifier: z
    .string()
    .trim()
    .toLowerCase()
    .min(1, 'Identifier is required')
    .max(254, 'Identifier must be at most 254 characters'),
  password: z
    .string()
    .min(1, 'Password is required')
    .max(128, 'Password must be at most 128 characters'),
})

export const updateProfileSchema = z
  .object({
    username: usernameSchema.optional(),
    fullName: nullableTrimmedText(100, 'Full name').optional(),
    bio: nullableTrimmedText(1000, 'Bio').optional(),
    avatarUrl: avatarUrlSchema.optional(),
  })
  .refine((data) => Object.values(data).some((value) => value !== undefined), {
    message: 'At least one profile field is required',
  })
