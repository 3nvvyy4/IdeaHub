import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import ConfirmDialog from '../components/ConfirmDialog'
import EmptyState from '../components/EmptyState'
import ErrorState from '../components/ErrorState'
import StatusBadge from '../components/StatusBadge'
import { LightbulbIcon } from '../components/icons'
import { getMyIdeas, withdrawIdea } from '../api/ideas'
import { useToast } from '../context/ToastContext'
import { IDEA_STATUSES, STATUS_LABELS } from '../utils/constants'
import { formatDate } from '../utils/format'

const FILTERS = [
  { value: 'all', label: 'All' },
  ...IDEA_STATUSES.map((status) => ({ value: status, label: STATUS_LABELS[status] })),
]

const STATUS_NOTES = {
  pending: 'Waiting for an admin to review this idea.',
  approved: 'Visible on the public feed.',
  rejected: 'An admin requested changes. Edit and resubmit it to send it back for review.',
  archived: 'Archived by an admin. It can no longer be edited, but you can withdraw it.',
}

export default function MyIdeasPage() {
  const { pushToast } = useToast()
  const [ideas, setIdeas] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [reloadKey, setReloadKey] = useState(0)
  const [statusFilter, setStatusFilter] = useState('all')
  const [withdrawTarget, setWithdrawTarget] = useState(null)
  const [withdrawing, setWithdrawing] = useState(false)

  useEffect(() => {
    const controller = new AbortController()
    let active = true

    setLoading(true)
    setError(null)

    getMyIdeas({ signal: controller.signal })
      .then((list) => {
        if (!active) {
          return
        }
        setIdeas(Array.isArray(list) ? list : [])
        setLoading(false)
      })
      .catch((requestError) => {
        if (!active || requestError?.name === 'AbortError') {
          return
        }
        setError(requestError)
        setLoading(false)
      })

    return () => {
      active = false
      controller.abort()
    }
  }, [reloadKey])

  const counts = { all: ideas.length }
  IDEA_STATUSES.forEach((status) => {
    counts[status] = ideas.filter((idea) => idea.status === status).length
  })

  const visibleIdeas =
    statusFilter === 'all' ? ideas : ideas.filter((idea) => idea.status === statusFilter)

  async function handleConfirmWithdraw() {
    if (!withdrawTarget) {
      return
    }

    const target = withdrawTarget
    setWithdrawing(true)

    try {
      await withdrawIdea(target.id)
      setIdeas((current) => current.filter((idea) => idea.id !== target.id))
      setWithdrawTarget(null)
      pushToast('Idea withdrawn.', 'success')
    } catch (error) {
      setWithdrawTarget(null)

      if (error?.status === 401) {
        pushToast('Please log in to withdraw an idea.', 'error')
      } else if (error?.status === 403) {
        pushToast(error.message || 'You can only withdraw your own ideas.', 'error')
      } else if (error?.status === 404) {
        setIdeas((current) => current.filter((idea) => idea.id !== target.id))
        pushToast('This idea was already removed.', 'info')
      } else if (error?.status === 409) {
        pushToast(error.message || 'This idea can no longer be withdrawn.', 'error')
      } else if (error?.status === 429) {
        pushToast(error.message || 'Too many attempts. Please try again later.', 'error')
      } else {
        pushToast(error?.message || 'Could not withdraw this idea. Please try again.', 'error')
      }
    } finally {
      setWithdrawing(false)
    }
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
            My Ideas
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">
            Track the status of your submissions, read admin feedback, and edit or resubmit ideas
            that need changes.
          </p>
        </div>
        <Link to="/propose" className="btn-primary shrink-0">
          Propose an idea
        </Link>
      </div>

      {loading && (
        <div className="mt-6 space-y-4">
          <div role="status" className="sr-only">
            Loading your ideas...
          </div>
          {[0, 1].map((key) => (
            <div key={key} className="card p-6" aria-hidden="true">
              <div className="flex gap-2">
                <div className="h-6 w-24 animate-pulse rounded-full bg-ink/5" />
                <div className="h-6 w-20 animate-pulse rounded-full bg-ink/5" />
              </div>
              <div className="mt-4 h-6 w-2/3 animate-pulse rounded bg-ink/5" />
              <div className="mt-3 space-y-2">
                <div className="h-3.5 w-full animate-pulse rounded bg-ink/5" />
                <div className="h-3.5 w-4/5 animate-pulse rounded bg-ink/5" />
              </div>
              <div className="mt-5 h-10 w-40 animate-pulse rounded-lg bg-ink/5" />
            </div>
          ))}
        </div>
      )}

      {!loading && error && (
        <ErrorState
          className="mt-6"
          title="Couldn't load your ideas"
          message={error.message}
          onRetry={() => setReloadKey((key) => key + 1)}
        />
      )}

      {!loading && !error && ideas.length === 0 && (
        <EmptyState
          className="mt-6"
          icon={<LightbulbIcon className="h-6 w-6" />}
          title="You haven't proposed any ideas yet"
          description="Share a project, event, or improvement with the CSCC Tech Department. An admin will review it before it goes live."
          action={
            <Link to="/propose" className="btn-primary">
              Propose your first idea
            </Link>
          }
        />
      )}

      {!loading && !error && ideas.length > 0 && (
        <>
          <div
            className="mt-6 flex flex-wrap gap-2"
            role="group"
            aria-label="Filter ideas by status"
          >
            {FILTERS.map((filter) => {
              const active = statusFilter === filter.value
              return (
                <button
                  key={filter.value}
                  type="button"
                  onClick={() => setStatusFilter(filter.value)}
                  aria-pressed={active}
                  className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors ${
                    active
                      ? 'border-accent bg-accent text-surface'
                      : 'border-line bg-surface text-muted hover:border-accent/40 hover:text-ink'
                  }`}
                >
                  {filter.label}
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-xs font-semibold ${
                      active ? 'bg-surface/20 text-surface' : 'bg-ink/5 text-muted'
                    }`}
                  >
                    {counts[filter.value] ?? 0}
                  </span>
                </button>
              )
            })}
          </div>

          <div className="mt-5 space-y-4">
            {visibleIdeas.length === 0 ? (
              <div className="card p-8 text-center">
                <p className="text-sm text-muted">
                  You don&apos;t have any {STATUS_LABELS[statusFilter]?.toLowerCase()} ideas.
                </p>
                <button
                  type="button"
                  onClick={() => setStatusFilter('all')}
                  className="btn-secondary mt-4"
                >
                  Show all ideas
                </button>
              </div>
            ) : (
              visibleIdeas.map((idea) => {
                const voteLabel = `${idea.voteCount} ${
                  idea.voteCount === 1 ? 'vote' : 'votes'
                }`
                const commentLabel = `${idea.commentCount} ${
                  idea.commentCount === 1 ? 'comment' : 'comments'
                }`

                return (
                  <article key={idea.id} className="card p-5 sm:p-6">
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <StatusBadge status={idea.status} />
                          {idea.isFeatured && <StatusBadge featured />}
                          <span className="inline-flex items-center rounded-full bg-accent/10 px-2.5 py-1 text-xs font-medium text-accent">
                            {idea.category}
                          </span>
                        </div>

                        <h2 className="mt-3 break-words text-lg font-semibold leading-snug tracking-tight text-ink">
                          <Link
                            to={`/ideas/${idea.id}`}
                            className="transition-colors hover:text-accent"
                          >
                            {idea.title}
                          </Link>
                        </h2>

                        <p className="mt-1.5 line-clamp-3 break-words text-sm leading-relaxed text-muted">
                          {idea.description}
                        </p>

                        <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
                          <span>Submitted {formatDate(idea.createdAt)}</span>
                          {idea.publishedAt && (
                            <span>Published {formatDate(idea.publishedAt)}</span>
                          )}
                          <span>{voteLabel}</span>
                          <span>{commentLabel}</span>
                        </div>

                        {STATUS_NOTES[idea.status] && (
                          <p className="mt-3 text-sm leading-relaxed text-muted">
                            {STATUS_NOTES[idea.status]}
                          </p>
                        )}
                      </div>

                      <div className="flex shrink-0 flex-wrap gap-2 sm:flex-col">
                        {idea.status !== 'archived' && (
                          <Link to={`/ideas/${idea.id}/edit`} className="btn-secondary">
                            {idea.status === 'rejected' ? 'Edit & resubmit' : 'Edit idea'}
                          </Link>
                        )}
                        <button
                          type="button"
                          onClick={() => setWithdrawTarget(idea)}
                          className="btn-danger-outline"
                        >
                          Withdraw
                        </button>
                      </div>
                    </div>

                    {idea.status === 'rejected' && (
                      <div className="mt-4 rounded-xl border border-danger/30 bg-danger/10 p-4">
                        <h3 className="text-sm font-semibold text-ink">Rejection reason</h3>
                        <p className="mt-1.5 whitespace-pre-wrap break-words text-sm leading-relaxed text-ink">
                          {idea.rejectionReason || 'No reason was provided.'}
                        </p>
                      </div>
                    )}
                  </article>
                )
              })
            )}
          </div>
        </>
      )}

      <ConfirmDialog
        open={Boolean(withdrawTarget)}
        title="Withdraw this idea?"
        description={
          withdrawTarget
            ? `"${withdrawTarget.title}" will be permanently deleted along with its votes and comments. This action can't be undone.`
            : ''
        }
        confirmLabel="Withdraw idea"
        cancelLabel="Keep idea"
        onConfirm={handleConfirmWithdraw}
        onCancel={() => {
          if (!withdrawing) {
            setWithdrawTarget(null)
          }
        }}
        busy={withdrawing}
      />
    </div>
  )
}
