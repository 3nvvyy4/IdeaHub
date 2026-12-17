const shortDateFormatter = new Intl.DateTimeFormat('en', {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
})

const longDateFormatter = new Intl.DateTimeFormat('en', {
  month: 'long',
  day: 'numeric',
  year: 'numeric',
})

function parseDate(value) {
  if (!value) {
    return null
  }
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? null : date
}

export function formatDate(value) {
  const date = parseDate(value)
  return date ? shortDateFormatter.format(date) : ''
}

export function formatDateLong(value) {
  const date = parseDate(value)
  return date ? longDateFormatter.format(date) : ''
}

export function getDisplayName(user) {
  if (!user) {
    return 'Unknown user'
  }
  const fullName = user.fullName?.trim()
  return fullName || user.username || 'Unknown user'
}

export function getInitials(name, fallback = '?') {
  const source = (name || '').trim() || fallback
  if (!source) {
    return '?'
  }
  const parts = source.split(/\s+/).filter(Boolean)
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase()
  }
  return source.slice(0, 2).toUpperCase()
}
