import { useEffect, useState } from 'react'
import { getDisplayName, getInitials } from '../utils/format'

const SIZE_CLASSES = {
  sm: 'h-8 w-8 text-xs',
  md: 'h-10 w-10 text-sm',
  lg: 'h-12 w-12 text-base',
}

const AVATAR_STYLES = [
  'bg-accent/15 text-accent',
  'bg-success/15 text-success',
  'bg-warning/15 text-warning',
  'bg-danger/15 text-danger',
]

function isHttpUrl(value) {
  if (typeof value !== 'string' || !value.trim()) {
    return false
  }
  try {
    const url = new URL(value)
    return url.protocol === 'http:' || url.protocol === 'https:'
  } catch {
    return false
  }
}

function hashString(value) {
  let hash = 0
  for (let index = 0; index < value.length; index += 1) {
    hash = (hash * 31 + value.charCodeAt(index)) >>> 0
  }
  return hash
}

export default function Avatar({ name, username, avatarUrl, size = 'md', className = '' }) {
  const [imageFailed, setImageFailed] = useState(false)
  const displayName = getDisplayName({ fullName: name, username })
  const sizeClass = SIZE_CLASSES[size] ?? SIZE_CLASSES.md
  const canShowImage = isHttpUrl(avatarUrl) && !imageFailed

  useEffect(() => {
    setImageFailed(false)
  }, [avatarUrl])

  if (canShowImage) {
    return (
      <img
        src={avatarUrl}
        alt={`${displayName}'s avatar`}
        onError={() => setImageFailed(true)}
        className={`shrink-0 rounded-full object-cover ${sizeClass} ${className}`}
      />
    )
  }

  const styleKey = `${username || ''}${displayName}`
  const styleClass = AVATAR_STYLES[hashString(styleKey) % AVATAR_STYLES.length]

  return (
    <span
      role="img"
      aria-label={`${displayName}'s avatar`}
      className={`inline-flex shrink-0 items-center justify-center rounded-full font-semibold ${sizeClass} ${styleClass} ${className}`}
    >
      {getInitials(name, username)}
    </span>
  )
}
