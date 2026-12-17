import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import Avatar from '../components/Avatar'
import CommentSection from '../components/CommentSection'
import ErrorState from '../components/ErrorState'
import StatusBadge from '../components/StatusBadge'
import VoteButton from '../components/VoteButton'
import {
  CalendarIcon,
  ChevronLeftIcon,
  CommentIcon,
  UpvoteIcon,
} from '../components/icons'
import { getComments } from '../api/comments'
import { getIdea } from '../api/ideas'
import { useAuth } from '../context/AuthContext'
import { formatDate, formatDateLong, getDisplayName } from '../utils/format'
import NotFoundPage from './NotFoundPage'

export default function IdeaDetailsPage() {
  const { id } = useParams()
  const { user } = useAuth()

  const [idea, setIdea] = useState(null)
  const [ideaLoading, setIdeaLoading] = useState(true)
  const [ideaError, setIdeaError] = useState(null)
  const [ideaReloadKey, setIdeaReloadKey] = useState(0)

  const [comments, setComments] = useState([])
  const [commentsLoading, setCommentsLoading] = useState(false)
  const [commentsError, setCommentsError] = useState(null)
  const [commentsReloadKey, setCommentsReloadKey] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    let active = true

    setIdea(null)
    setIdeaError(null)
    setIdeaLoading(true)
    setComments([])
    setCommentsError(null)

    getIdea(id, { signal: controller.signal })
      .then((nextIdea) => {
        if (!active) {
          return
        }
        setIdea(nextIdea)
        setIdeaLoading(false)
      })
      .catch((requestError) => {
        if (!active || requestError?.name === 'AbortError') {
          return
        }
        setIdeaError(requestError)
        setIdeaLoading(false)
      })

    return () => {
      active = false
      controller.abort()
    }
  }, [id, ideaReloadKey, user?.id])

  const loadedIdeaId = idea?.id

  useEffect(() => {
    if (!loadedIdeaId) {
      return undefined
    }

    const controller = new AbortController()
    let active = true

    setCommentsLoading(true)
    setCommentsError(null)

    getComments(loadedIdeaId, { signal: controller.signal })
      .then((list) => {
        if (!active) {
          return
        }
        setComments(list)
        setCommentsLoading(false)
      })
      .catch((requestError) => {
        if (!active || requestError?.name === 'AbortError') {
          return
        }
        setCommentsError(requestError)
        setCommentsLoading(false)
      })

    return () => {
      active = false
      controller.abort()
    }
  }, [loadedIdeaId, commentsReloadKey, user?.id])

  useEffect(() => {
    if (idea?.title) {
      document.title = `${idea.title} — IdeaHub`
    }
  }, [idea?.title])

  function handleIdeaUpdate(updatedIdea) {
    setIdea((current) =>
      current && current.id === updatedIdea.id ? { ...current, ...updatedIdea } : current,
    )
  }

  if (ideaLoading) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
        <div role="status" className="sr-only">
          Loading idea...
        </div>
        <div className="h-4 w-28 animate-pulse rounded bg-ink/5" aria-hidden="true" />
        <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_18rem]" aria-hidden="true">
          <div className="card p-6 sm:p-8">
            <div className="flex gap-2">
              <div className="h-6 w-20 animate-pulse rounded-full bg-ink/5" />
              <div className="h-6 w-24 animate-pulse rounded-full bg-ink/5" />
            </div>
            <div className="mt-4 h-8 w-4/5 animate-pulse rounded bg-ink/5" />
            <div className="mt-2 h-8 w-1/2 animate-pulse rounded bg-ink/5" />
            <div className="mt-5 flex items-center gap-3 border-y border-line py-4">
              <div className="h-10 w-10 animate-pulse rounded-full bg-ink/5" />
              <div className="space-y-1.5">
                <div className="h-3.5 w-28 animate-pulse rounded bg-ink/5" />
                <div className="h-3 w-20 animate-pulse rounded bg-ink/5" />
              </div>
            </div>
            <div className="mt-6 space-y-2.5">
              <div className="h-4 w-full animate-pulse rounded bg-ink/5" />
              <div className="h-4 w-full animate-pulse rounded bg-ink/5" />
              <div className="h-4 w-5/6 animate-pulse rounded bg-ink/5" />
              <div className="h-4 w-2/3 animate-pulse rounded bg-ink/5" />
            </div>
          </div>
          <div className="card h-fit p-5">
            <div className="h-4 w-32 animate-pulse rounded bg-ink/5" />
            <div className="mt-4 grid grid-cols-2 gap-3">
              <div className="h-20 animate-pulse rounded-lg bg-ink/5" />
              <div className="h-20 animate-pulse rounded-lg bg-ink/5" />
            </div>
            <div className="mt-4 h-10 animate-pulse rounded-lg bg-ink/5" />
          </div>
        </div>
      </div>
    )
  }

  if (ideaError) {
    if (ideaError.status === 404 || ideaError.status === 400) {
      return (
        <NotFoundPage
          title="Idea not found"
          message="We couldn't find this idea. It may have been removed or isn't public."
        />
      )
    }

    return (
      <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
        <ErrorState
          title="Couldn't load this idea"
          message={ideaError.message}
          onRetry={() => setIdeaReloadKey((key) => key + 1)}
        />
      </div>
    )
  }

  if (!idea) {
    return null
  }

  const authorName = getDisplayName(idea.author)
  const dateValue = idea.publishedAt || idea.createdAt
  const dateLabel = idea.publishedAt
    ? `Published ${formatDateLong(idea.publishedAt)}`
    : `Submitted ${formatDateLong(idea.createdAt)}`

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
      <Link
        to="/"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-muted transition-colors hover:text-ink"
      >
        <ChevronLeftIcon className="h-4 w-4" />
        Back to feed
      </Link>

      {idea.status !== 'approved' && (
        <div className="mt-5 flex flex-wrap items-center gap-2 rounded-xl border border-warning/30 bg-warning/10 px-4 py-3 text-sm text-ink">
          <StatusBadge status={idea.status} />
          <span>
            This idea is not publicly visible. Only its author and admins can view it right now.
          </span>
        </div>
      )}

      {idea.status === 'rejected' && idea.rejectionReason && (
        <div className="mt-4 rounded-xl border border-danger/30 bg-danger/10 p-4">
          <h2 className="text-sm font-semibold text-ink">Rejection reason</h2>
          <p className="mt-1.5 whitespace-pre-wrap break-words text-sm leading-relaxed text-ink">
            {idea.rejectionReason}
          </p>
        </div>
      )}

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_18rem]">
        <article className="card min-w-0 p-6 sm:p-8">
          <div className="flex flex-wrap items-center gap-2">
            {idea.isFeatured && <StatusBadge featured />}
            <span className="inline-flex items-center rounded-full bg-accent/10 px-2.5 py-1 text-xs font-medium text-accent">
              {idea.category}
            </span>
            {idea.status !== 'approved' && <StatusBadge status={idea.status} />}
          </div>

          <h1 className="mt-4 break-words text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
            {idea.title}
          </h1>

          <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-3 border-y border-line py-4">
            <div className="flex min-w-0 items-center gap-3">
              <Avatar
                name={idea.author.fullName}
                username={idea.author.username}
                avatarUrl={idea.author.avatarUrl}
                size="md"
              />
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-ink">{authorName}</p>
                <p className="truncate text-xs text-muted">@{idea.author.username}</p>
              </div>
            </div>
            <div className="flex items-center gap-1.5 text-sm text-muted sm:ml-auto">
              <CalendarIcon className="h-4 w-4 shrink-0" />
              <span>{dateLabel}</span>
            </div>
          </div>

          <div className="mt-6 whitespace-pre-wrap break-words text-base leading-relaxed text-ink">
            {idea.description}
          </div>
        </article>

        <aside aria-label="Idea statistics" className="flex min-w-0 flex-col gap-4">
          <div className="card p-5">
            <h2 className="text-sm font-semibold text-ink">Community activity</h2>
            <dl className="mt-4 grid grid-cols-2 gap-3">
              <div className="rounded-lg bg-page p-4 text-center">
                <dt className="flex items-center justify-center gap-1.5 text-xs font-medium text-muted">
                  <UpvoteIcon className="h-3.5 w-3.5" />
                  Upvotes
                </dt>
                <dd className="mt-1 text-2xl font-semibold text-ink">{idea.voteCount}</dd>
              </div>
              <div className="rounded-lg bg-page p-4 text-center">
                <dt className="flex items-center justify-center gap-1.5 text-xs font-medium text-muted">
                  <CommentIcon className="h-3.5 w-3.5" />
                  Comments
                </dt>
                <dd className="mt-1 text-2xl font-semibold text-ink">{idea.commentCount}</dd>
              </div>
            </dl>

            <VoteButton
              idea={idea}
              onUpdate={handleIdeaUpdate}
              variant="details"
              className="mt-4"
            />
            {idea.status !== 'approved' && (
              <p className="mt-2 text-xs leading-relaxed text-muted">
                Voting is available once this idea is approved.
              </p>
            )}

            {dateValue && (
              <p className="mt-4 text-xs text-muted">
                {idea.publishedAt
                  ? `Published on ${formatDate(idea.publishedAt)}`
                  : `Submitted on ${formatDate(idea.createdAt)}`}
              </p>
            )}
          </div>
        </aside>
      </div>

      <section aria-labelledby="comments-heading" className="mt-8">
        <div className="flex items-center gap-2">
          <h2 id="comments-heading" className="text-lg font-semibold tracking-tight text-ink">
            Discussion
          </h2>
          <span className="rounded-full bg-ink/5 px-2 py-0.5 text-xs font-medium text-muted">
            {idea.commentCount}
          </span>
        </div>

        <CommentSection
          idea={idea}
          comments={comments}
          loading={commentsLoading}
          error={commentsError}
          onRetry={() => setCommentsReloadKey((key) => key + 1)}
          onCommentsChange={setComments}
          onIdeaUpdate={handleIdeaUpdate}
        />
      </section>
    </div>
  )
}
