import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import Avatar from '../components/Avatar'
import EmptyState from '../components/EmptyState'
import ErrorState from '../components/ErrorState'
import StatusBadge from '../components/StatusBadge'
import {
  CalendarIcon,
  ChevronLeftIcon,
  CommentIcon,
  UpvoteIcon,
} from '../components/icons'
import { getComments } from '../api/comments'
import { getIdea } from '../api/ideas'
import { formatDate, formatDateLong, getDisplayName } from '../utils/format'
import NotFoundPage from './NotFoundPage'

export default function IdeaDetailsPage() {
  const { id } = useParams()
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
  }, [id, ideaReloadKey])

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
  }, [loadedIdeaId, commentsReloadKey])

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
          <span>This idea is not publicly visible. Only its author and admins can view it right now.</span>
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
        <article className="card p-6 sm:p-8">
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
            <div className="flex items-center gap-3">
              <Avatar
                name={idea.author.fullName}
                username={idea.author.username}
                avatarUrl={idea.author.avatarUrl}
                size="md"
              />
              <div>
                <p className="text-sm font-medium text-ink">{authorName}</p>
                <p className="text-xs text-muted">@{idea.author.username}</p>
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

        <aside aria-label="Idea statistics" className="flex flex-col gap-4">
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
            {dateValue && (
              <p className="mt-4 text-xs text-muted">
                {idea.publishedAt ? `Published on ${formatDate(idea.publishedAt)}` : `Submitted on ${formatDate(idea.createdAt)}`}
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
            {commentsLoading ? idea.commentCount : comments.length}
          </span>
        </div>

        <div className="mt-4 space-y-3">
          {commentsLoading && (
            <>
              <div role="status" className="sr-only">
                Loading comments...
              </div>
              {[0, 1].map((key) => (
                <div key={key} className="card p-5" aria-hidden="true">
                  <div className="flex items-start gap-3">
                    <div className="h-8 w-8 animate-pulse rounded-full bg-ink/5" />
                    <div className="flex-1 space-y-2.5">
                      <div className="h-3.5 w-40 animate-pulse rounded bg-ink/5" />
                      <div className="h-3.5 w-full animate-pulse rounded bg-ink/5" />
                      <div className="h-3.5 w-3/4 animate-pulse rounded bg-ink/5" />
                    </div>
                  </div>
                </div>
              ))}
            </>
          )}

          {!commentsLoading && commentsError && (
            <ErrorState
              title="Couldn't load comments"
              message={commentsError.message}
              onRetry={() => setCommentsReloadKey((key) => key + 1)}
            />
          )}

          {!commentsLoading && !commentsError && comments.length === 0 && (
            <EmptyState
              icon={<CommentIcon className="h-6 w-6" />}
              title="No comments yet"
              description="There's no discussion on this idea yet."
            />
          )}

          {!commentsLoading &&
            !commentsError &&
            comments.map((comment) => {
              const commentAuthor = getDisplayName(comment.author)
              return (
                <article key={comment.id} className="card p-5">
                  <div className="flex items-start gap-3">
                    <Avatar
                      name={comment.author.fullName}
                      username={comment.author.username}
                      avatarUrl={comment.author.avatarUrl}
                      size="sm"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                        <p className="text-sm font-medium text-ink">{commentAuthor}</p>
                        <p className="text-xs text-muted">@{comment.author.username}</p>
                        <time
                          dateTime={comment.createdAt}
                          className="text-xs text-muted"
                        >
                          &middot; {formatDate(comment.createdAt)}
                        </time>
                      </div>
                      <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-relaxed text-ink">
                        {comment.content}
                      </p>
                    </div>
                  </div>
                </article>
              )
            })}
        </div>
      </section>
    </div>
  )
}
