const USERNAME_PATTERN = /^[A-Za-z0-9_.-]+$/
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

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
  } else if (!USERNAME_PATTERN.test(trimmedUsername)) {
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
