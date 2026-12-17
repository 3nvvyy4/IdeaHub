import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import CommentItem from './CommentItem'
import EmptyState from './EmptyState'
import ErrorState from './ErrorState'
import Spinner from './Spinner'
import { CommentIcon } from './icons'
import { getFieldErrors } from '../api/client'
import { createComment } from '../api/comments'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { validateComment } from '../utils/validation'

function getErrorMessage(error, fallback) {
  return error?.message || fallback
}

export default function CommentSection({
  idea,
  comments,
  loading,
  error,
  onRetry,
  onCommentsChange,
  onIdeaUpdate,
}) {
  const { user } = useAuth()
  const { pushToast } = useToast()
  const location = useLocation()
  const [content, setContent] = useState('')
  const [contentError, setContentError] = useState('')
  const [formError, setFormError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const isApproved = idea.status === 'approved'
  const loginState = { from: `${location.pathname}${location.search}` }

  async function handleCreate(event) {
    event.preventDefault()
    const validationError = validateComment(content)
    if (validationError) {
      setContentError(validationError)
      return
    }

    setSubmitting(true)
    setContentError('')
    setFormError('')

    try {
      const created = await createComment(idea.id, content.trim())
      onCommentsChange((current) => [...current, created])
      onIdeaUpdate({
        id: idea.id,
        commentCount: (Number(idea.commentCount) || 0) + 1,
      })
      setContent('')
      pushToast('Comment posted.', 'success')
    } catch (error) {
      const message = getErrorMessage(error, 'Could not post your comment. Please try again.')
      if (error?.status === 422) {
        const fieldErrors = getFieldErrors(error)
        if (fieldErrors.content) {
          setContentError(fieldErrors.content)
          pushToast(fieldErrors.content, 'error')
        } else if (fieldErrors.body) {
          setFormError(fieldErrors.body)
          pushToast(fieldErrors.body, 'error')
        } else {
          setFormError(message)
          pushToast(message, 'error')
        }
      } else if (error?.status === 401) {
        pushToast('Please log in to comment.', 'error')
      } else if (error?.status === 403) {
        pushToast(
          getErrorMessage(error, 'You are not allowed to comment on this idea.'),
          'error',
        )
      } else if (error?.status === 404) {
        pushToast(getErrorMessage(error, 'This idea is no longer available.'), 'error')
      } else if (error?.status === 409) {
        const conflictMessage = getErrorMessage(
          error,
          'Only approved ideas can receive comments.',
        )
        setFormError(conflictMessage)
        pushToast(conflictMessage, 'error')
      } else if (error?.status === 429) {
        pushToast(
          getErrorMessage(error, 'Too many attempts. Please try again later.'),
          'error',
        )
      } else {
        setFormError(message)
        pushToast(message, 'error')
      }
    } finally {
      setSubmitting(false)
    }
  }

  function handleUpdated(updated) {
    onCommentsChange((current) =>
      current.map((comment) => (comment.id === updated.id ? updated : comment)),
    )
  }

  function handleModerated(updated, previous) {
    const wasVisible = previous ? !previous.isHidden : true
    const isVisible = !updated.isHidden
    onCommentsChange((current) =>
      current.map((comment) =>
        comment.id === updated.id ? { ...comment, ...updated } : comment,
      ),
    )
    if (wasVisible !== isVisible) {
      onIdeaUpdate({
        id: idea.id,
        commentCount: Math.max(
          0,
          (Number(idea.commentCount) || 0) + (isVisible ? 1 : -1),
        ),
      })
    }
  }

  function handleDeleted(comment) {
    onCommentsChange((current) => current.filter((item) => item.id !== comment.id))
    if (!comment.isHidden) {
      onIdeaUpdate({
        id: idea.id,
        commentCount: Math.max(0, (Number(idea.commentCount) || 0) - 1),
      })
    }
  }

  return (
    <div className="mt-4">
      {isApproved ? (
        user ? (
          <form onSubmit={handleCreate} noValidate className="card p-5">
            <label htmlFor="new-comment" className="label">
              Add a comment
            </label>
            <textarea
              id="new-comment"
              rows={3}
              maxLength={2000}
              value={content}
              onChange={(event) => {
                setContent(event.target.value)
                if (contentError) {
                  setContentError('')
                }
                if (formError) {
                  setFormError('')
                }
              }}
              placeholder="Share your thoughts on this idea..."
              disabled={submitting}
              className={`input resize-y ${contentError ? 'input-error' : ''}`}
              aria-invalid={Boolean(contentError)}
              aria-describedby={contentError ? 'new-comment-error' : 'new-comment-hint'}
            />
            {contentError && (
              <p id="new-comment-error" className="mt-1.5 text-sm text-danger">
                {contentError}
              </p>
            )}
            {formError && (
              <p role="alert" className="mt-1.5 text-sm text-danger">
                {formError}
              </p>
            )}
            <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <p id="new-comment-hint" className="text-xs text-muted">
                {content.length}/2000 characters
              </p>
              <button type="submit" disabled={submitting} className="btn-primary shrink-0">
                {submitting ? (
                  <>
                    <Spinner className="h-4 w-4" />
                    Posting...
                  </>
                ) : (
                  'Post comment'
                )}
              </button>
            </div>
          </form>
        ) : (
          <div className="card flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-muted">Log in to join the discussion.</p>
            <div className="flex shrink-0 flex-wrap gap-2">
              <Link to="/login" state={loginState} className="btn-primary">
                Log in to comment
              </Link>
              <Link to="/signup" state={loginState} className="btn-secondary">
                Sign Up
              </Link>
            </div>
          </div>
        )
      ) : (
        <div className="card border-warning/30 bg-warning/10 p-4 text-sm text-ink">
          Only approved ideas can receive comments. This idea is currently {idea.status}.
        </div>
      )}

      <div className="mt-4 space-y-3">
        {loading && (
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

        {!loading && error && (
          <ErrorState
            title="Couldn't load comments"
            message={error.message}
            onRetry={onRetry}
          />
        )}

        {!loading && !error && comments.length === 0 && (
          <EmptyState
            icon={<CommentIcon className="h-6 w-6" />}
            title="No comments yet"
            description={
              isApproved && user
                ? "There's no discussion on this idea yet. Be the first to share your thoughts."
                : "There's no discussion on this idea yet."
            }
          />
        )}

        {!loading &&
          !error &&
          comments.map((comment) => (
            <CommentItem
              key={comment.id}
              comment={comment}
              currentUser={user}
              onUpdated={handleUpdated}
              onModerated={handleModerated}
              onDeleted={handleDeleted}
            />
          ))}
      </div>
    </div>
  )
}
