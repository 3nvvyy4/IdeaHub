import { Link } from 'react-router-dom'
import Avatar from './Avatar'
import Spinner from './Spinner'
import StatusBadge from './StatusBadge'
import { PinIcon } from './icons'
import { formatDate, getDisplayName } from '../utils/format'

export default function AdminIdeaCard({
  idea,
  busyAction = '',
  onApprove,
  onReject,
  onPin,
  onUnpin,
  onArchive,
  onRestore,
}) {
  const isBusy = Boolean(busyAction)
  const authorName = getDisplayName(idea.author)
  const voteLabel = `${idea.voteCount} ${idea.voteCount === 1 ? 'vote' : 'votes'}`
  const commentLabel = `${idea.commentCount} ${idea.commentCount === 1 ? 'comment' : 'comments'}`

  return (
    <article className="card p-5 sm:p-6">
      <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={idea.status} />
            {idea.isFeatured && <StatusBadge featured />}
            <span className="inline-flex items-center rounded-full bg-accent/10 px-2.5 py-1 text-xs font-medium text-accent">
              {idea.category}
            </span>
          </div>

          <h2 className="mt-3 break-words text-lg font-semibold leading-snug tracking-tight text-ink">
            <Link to={`/ideas/${idea.id}`} className="transition-colors hover:text-accent">
              {idea.title}
            </Link>
          </h2>

          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-muted">
            <div className="flex min-w-0 max-w-full items-center gap-2">
              <Avatar
                name={idea.author?.fullName}
                username={idea.author?.username}
                avatarUrl={idea.author?.avatarUrl}
                size="sm"
              />
              <span className="truncate font-medium text-ink">{authorName}</span>
              {idea.author?.username && (
                <span className="truncate">@{idea.author.username}</span>
              )}
            </div>
            <span>Submitted {formatDate(idea.createdAt)}</span>
            {idea.publishedAt && <span>Published {formatDate(idea.publishedAt)}</span>}
            {idea.reviewedAt && <span>Reviewed {formatDate(idea.reviewedAt)}</span>}
            <span>{voteLabel}</span>
            <span>{commentLabel}</span>
          </div>

          <div className="mt-4 whitespace-pre-wrap break-words text-sm leading-relaxed text-ink">
            {idea.description}
          </div>

          {idea.status === 'rejected' && (
            <div className="mt-4 rounded-xl border border-danger/30 bg-danger/10 p-4">
              <h3 className="text-sm font-semibold text-ink">Rejection reason</h3>
              <p className="mt-1.5 whitespace-pre-wrap break-words text-sm leading-relaxed text-ink">
                {idea.rejectionReason || 'No reason was provided.'}
              </p>
            </div>
          )}
        </div>

        <div className="flex shrink-0 flex-wrap gap-2 lg:w-44 lg:flex-col">
          {idea.status === 'pending' && (
            <>
              <button
                type="button"
                onClick={() => onApprove(idea)}
                disabled={isBusy}
                className="btn-primary"
              >
                {busyAction === 'approve' ? (
                  <>
                    <Spinner className="h-4 w-4" />
                    Approving...
                  </>
                ) : (
                  'Approve'
                )}
              </button>
              <button
                type="button"
                onClick={() => onReject(idea)}
                disabled={isBusy}
                className="btn-danger-outline"
              >
                Reject
              </button>
            </>
          )}

          {idea.status === 'approved' && (
            <>
              {idea.isFeatured ? (
                <button
                  type="button"
                  onClick={() => onUnpin(idea)}
                  disabled={isBusy}
                  className="btn-secondary"
                >
                  {busyAction === 'unpin' ? (
                    <>
                      <Spinner className="h-4 w-4" />
                      Unpinning...
                    </>
                  ) : (
                    <>
                      <PinIcon className="h-4 w-4 text-accent" />
                      Unpin
                    </>
                  )}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => onPin(idea)}
                  disabled={isBusy}
                  className="btn-secondary"
                >
                  {busyAction === 'pin' ? (
                    <>
                      <Spinner className="h-4 w-4" />
                      Pinning...
                    </>
                  ) : (
                    <>
                      <PinIcon className="h-4 w-4 text-muted" />
                      Pin to feed
                    </>
                  )}
                </button>
              )}
              <button
                type="button"
                onClick={() => onArchive(idea)}
                disabled={isBusy}
                className="btn-danger-outline"
              >
                Archive
              </button>
            </>
          )}

          {idea.status === 'archived' && (
            <button
              type="button"
              onClick={() => onRestore(idea)}
              disabled={isBusy}
              className="btn-primary"
            >
              {busyAction === 'restore' ? (
                <>
                  <Spinner className="h-4 w-4" />
                  Restoring...
                </>
              ) : (
                'Restore'
              )}
            </button>
          )}

          <Link to={`/ideas/${idea.id}`} className="btn-secondary">
            View details
          </Link>
        </div>
      </div>
    </article>
  )
}
