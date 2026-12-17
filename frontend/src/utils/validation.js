import { CATEGORIES } from './constants'

const USERNAME_PATTERN = /^[a-z0-9_.-]+$/
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function isValidHttpUrl(value) {
  if (!/^https?:\/\//i.test(value)) {
    return false
  }
  try {
    const url = new URL(value)
    return (
      (url.protocol === 'http:' || url.protocol === 'https:') && url.hostname.length > 0
    )
  } catch {
    return false
  }
}

export function validateLogin({ identifier, password }) {
  const errors = {}
  const trimmedIdentifier = identifier.trim()

  if (!trimmedIdentifier) {
    errors.identifier = 'Enter your email or username.'
  } else if (trimmedIdentifier.length > 254) {
    errors.identifier = 'Email or username must be at most 254 characters.'
  }

  if (!password) {
    errors.password = 'Enter your password.'
  } else if (password.length > 128) {
    errors.password = 'Password must be at most 128 characters.'
  }

  return errors
}

export function validateSignup({ username, email, password }) {
  const errors = {}
  const trimmedUsername = username.trim()
  const trimmedEmail = email.trim()

  if (!trimmedUsername) {
    errors.username = 'Username is required.'
  } else if (trimmedUsername.length < 3) {
    errors.username = 'Username must be at least 3 characters.'
  } else if (trimmedUsername.length > 30) {
    errors.username = 'Username must be at most 30 characters.'
  } else if (!USERNAME_PATTERN.test(trimmedUsername.toLowerCase())) {
    errors.username = 'Username may contain only letters, numbers, dots, underscores, and hyphens.'
  }

  if (!trimmedEmail) {
    errors.email = 'Email is required.'
  } else if (trimmedEmail.length > 254) {
    errors.email = 'Email must be at most 254 characters.'
  } else if (!EMAIL_PATTERN.test(trimmedEmail)) {
    errors.email = 'Enter a valid email address.'
  }

  if (!password) {
    errors.password = 'Password is required.'
  } else if (password.length < 8) {
    errors.password = 'Password must be at least 8 characters.'
  } else if (password.length > 128) {
    errors.password = 'Password must be at most 128 characters.'
  }

  return errors
}

export function validateIdea({ title, description, category }) {
  const errors = {}
  const trimmedTitle = title.trim()
  const trimmedDescription = description.trim()

  if (!trimmedTitle) {
    errors.title = 'Title is required.'
  } else if (trimmedTitle.length > 150) {
    errors.title = 'Title must be at most 150 characters.'
  }

  if (!trimmedDescription) {
    errors.description = 'Description is required.'
  } else if (trimmedDescription.length > 5000) {
    errors.description = 'Description must be at most 5000 characters.'
  }

  if (!CATEGORIES.includes(category)) {
    errors.category = 'Choose a category.'
  }

  return errors
}

export function validateComment(content) {
  const trimmed = content.trim()
  if (!trimmed) {
    return 'Comment content is required.'
  }
  if (trimmed.length > 2000) {
    return 'Comment must be at most 2000 characters.'
  }
  return ''
}

export function validateRejectionReason(reason) {
  const trimmed = reason.trim()
  if (!trimmed) {
    return 'Rejection reason is required.'
  }
  if (trimmed.length > 2000) {
    return 'Rejection reason must be at most 2000 characters.'
  }
  return ''
}

export function validateProfile({ username, fullName, bio, avatarUrl }) {
  const errors = {}
  const normalizedUsername = username.trim().toLowerCase()

  if (!normalizedUsername) {
    errors.username = 'Username is required.'
  } else if (normalizedUsername.length < 3) {
    errors.username = 'Username must be at least 3 characters.'
  } else if (normalizedUsername.length > 30) {
    errors.username = 'Username must be at most 30 characters.'
  } else if (!USERNAME_PATTERN.test(normalizedUsername)) {
    errors.username = 'Username may contain only letters, numbers, dots, underscores, and hyphens.'
  }

  if (fullName.trim().length > 100) {
    errors.fullName = 'Full name must be at most 100 characters.'
  }

  if (bio.trim().length > 1000) {
    errors.bio = 'Bio must be at most 1000 characters.'
  }

  const trimmedAvatarUrl = avatarUrl.trim()
  if (trimmedAvatarUrl) {
    if (trimmedAvatarUrl.length > 2048) {
      errors.avatarUrl = 'Avatar URL must be at most 2048 characters.'
    } else if (!isValidHttpUrl(trimmedAvatarUrl)) {
      errors.avatarUrl = 'Avatar URL must be a valid http:// or https:// URL.'
    }
  }

  return errors
}
