import { PinIcon } from './icons'

const STATUS_CONFIG = {
  pending: {
    label: 'Pending',
    dotClass: 'bg-warning',
    badgeClass: 'border-warning/30 bg-warning/10 text-ink',
  },
  approved: {
    label: 'Approved',
    dotClass: 'bg-success',
    badgeClass: 'border-success/30 bg-success/10 text-ink',
  },
  rejected: {
    label: 'Rejected',
    dotClass: 'bg-danger',
    badgeClass: 'border-danger/30 bg-danger/10 text-ink',
  },
  archived: {
    label: 'Archived',
    dotClass: 'bg-muted',
    badgeClass: 'border-line bg-ink/5 text-muted',
  },
}

export default function StatusBadge({ status, featured = false, className = '' }) {
  if (featured) {
    return (
      <span
        className={`inline-flex items-center gap-1 rounded-full bg-accent px-2.5 py-1 text-xs font-semibold text-surface ${className}`}
      >
        <PinIcon className="h-3 w-3" />
        Featured
      </span>
    )
  }

  const config = STATUS_CONFIG[status]
  if (!config) {
    return null
  }

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium ${config.badgeClass} ${className}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${config.dotClass}`} aria-hidden="true" />
      {config.label}
    </span>
  )
}
