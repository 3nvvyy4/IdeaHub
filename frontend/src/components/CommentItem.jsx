import { useId, useState } from 'react'
import Avatar from './Avatar'
import ConfirmDialog from './ConfirmDialog'
import Spinner from './Spinner'
import { setCommentHidden } from '../api/admin'
import { getFieldErrors } from '../api/client'
import { deleteComment, updateComment } from '../api/comments'
import { useToast } from '../context/ToastContext'
import { formatDate, getDisplayName } from '../utils/format'
import { validateComment } from '../utils/validation'

function getErrorMessage(error, fallback) {
  return error?.message || fallback
}

export default function CommentItem({
  comment,
  currentUser,
  onUpdated,
  onModerated,
  onDeleted,
}) {
  const { pushToast } = useToast()
  const editFieldId = useId()
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(comment.content)
  const [editError, setEditError] = useState('')
  const [saving, setSaving] = useState(false)
  const [moderating, setModerating] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [deleting, setDeleting] = useState(false)

  const isOwner = Boolean(currentUser && currentUser.id === comment.author.id)
  const isAdmin = currentUser?.role === 'admin'
  const canDelete = isOwner || isAdmin
  const authorName = getDisplayName(comment.author)

  function startEditing() {
    setDraft(comment.content)
    setEditError('')
    setEditing(true)
  }

  function cancelEditing() {
    setDraft(comment.content)
    setEditError('')
    setEditing(false)
  }

  async function handleSaveEdit(event) {
    event.preventDefault()
    const validationError = validateComment(draft)
    if (validationError) {
      setEditError(validationError)
      return
    }

    setSaving(true)
    setEditError('')

    try {
      const updated = await updateComment(comment.id, draft.trim())
      onUpdated(updated)
      setEditing(false)
      pushToast('Comment updated.', 'success')
    } catch (error) {
      if (error?.status === 422) {
        const fieldErrors = getFieldErrors(error)
        const message =
          fieldErrors.content || error.message || 'Comment could not be updated.'
        setEditError(message)
        pushToast(message, 'error')
      } else if (error?.status === 401) {
        pushToast('Please log in to edit your comment.', 'error')
      } else if (error?.status === 403) {
        const message = getErrorMessage(error, 'You can only edit your own comments.')
        setEditError(message)
        pushToast(message, 'error')
      } else if (error?.status === 404) {
        pushToast(getErrorMessage(error, 'Comment not found.'), 'error')
      } else if (error?.status === 409) {
        pushToast(
          getErrorMessage(error, 'This comment can no longer be edited.'),
          'error',
        )
      } else if (error?.status === 429) {
        pushToast(
          getErrorMessage(error, 'Too many attempts. Please try again later.'),
          'error',
        )
      } else {
        const message = getErrorMessage(
          error,
          'Could not update your comment. Please try again.',
        )
        setEditError(message)
        pushToast(message, 'error')
      }
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete() {
    setDeleting(true)
    try {
      await deleteComment(comment.id)
      onDeleted(comment)
      setDeleteOpen(false)
      pushToast('Comment deleted.', 'success')
    } catch (error) {
      if (error?.status === 404) {
        onDeleted(comment)
        setDeleteOpen(false)
        pushToast('This comment was already removed.', 'info')
      } else if (error?.status === 401) {
        pushToast('Please log in to delete this comment.', 'error')
      } else if (error?.status === 403) {
        pushToast(
          getErrorMessage(error, 'You are not allowed to delete this comment.'),
          'error',
        )
      } else if (error?.status === 409) {
        pushToast(
          getErrorMessage(error, 'This comment can no longer be deleted.'),
          'error',
        )
      } else if (error?.status === 429) {
        pushToast(
          getErrorMessage(error, 'Too many attempts. Please try again later.'),
          'error',
        )
      } else {
        pushToast(
          getErrorMessage(error, 'Could not delete this comment. Please try again.'),
          'error',
        )
      }
    } finally {
      setDeleting(false)
    }
  }

  async function handleToggleHidden() {
    const nextHidden = !comment.isHidden
    setModerating(true)
    try {
      const updated = await setCommentHidden(comment.id, nextHidden)
      onModerated(updated, comment)
      pushToast(nextHidden ? 'Comment hidden.' : 'Comment unhidden.', 'success')
    } catch (error) {
      if (error?.status === 401) {
        pushToast('Please log in to moderate comments.', 'error')
      } else if (error?.status === 403) {
        pushToast(
          getErrorMessage(error, 'Admin access is required to moderate comments.'),
          'error',
        )
      } else if (error?.status === 404) {
        pushToast(getErrorMessage(error, 'Comment not found.'), 'error')
      } else if (error?.status === 409) {
        pushToast(
          getErrorMessage(error, 'This comment can no longer be moderated.'),
          'error',
        )
      } else if (error?.status === 429) {
        pushToast(
          getErrorMessage(error, 'Too many attempts. Please try again later.'),
          'error',
        )
      } else {
        pushToast(
          getErrorMessage(error, 'Could not update comment visibility. Please try again.'),
          'error',
        )
      }
    } finally {
      setModerating(false)
    }
  }

  return (
    <article className={`card p-5 ${comment.isHidden ? 'border-warning/40 bg-warning/10' : ''}`}>
      <div className="flex items-start gap-3">
        <Avatar
          name={comment.author.fullName}
          username={comment.author.username}
          avatarUrl={comment.author.avatarUrl}
          size="sm"
        />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <p className="min-w-0 break-words text-sm font-medium text-ink">{authorName}</p>
            {isOwner && (
              <span className="rounded-full bg-accent/10 px-2 py-0.5 text-[11px] font-medium text-accent">
                You
              </span>
            )}
            {comment.isHidden && (
              <span className="rounded-full border border-warning/30 bg-warning/10 px-2 py-0.5 text-[11px] font-medium text-ink">
                Hidden
              </span>
            )}
            <p className="min-w-0 break-words text-xs text-muted">@{comment.author.username}</p>
            <time dateTime={comment.createdAt} className="text-xs text-muted">
              &middot; {formatDate(comment.createdAt)}
            </time>
          </div>

          {editing ? (
            <form onSubmit={handleSaveEdit} noValidate className="mt-3">
              <label htmlFor={editFieldId} className="sr-only">
                Edit comment
              </label>
              <textarea
                id={editFieldId}
                rows={3}
                maxLength={2000}
                value={draft}
                onChange={(event) => {
                  setDraft(event.target.value)
                  if (editError) {
                    setEditError('')
                  }
                }}
                disabled={saving}
                className={`input resize-y ${editError ? 'input-error' : ''}`}
                aria-invalid={Boolean(editError)}
                aria-describedby={editError ? `${editFieldId}-error` : `${editFieldId}-hint`}
              />
              {editError && (
                <p id={`${editFieldId}-error`} className="mt-1.5 text-sm text-danger">
                  {editError}
                </p>
              )}
              <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                <span id={`${editFieldId}-hint`} className="text-xs text-muted">
                  {draft.length}/2000 characters
                </span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={cancelEditing}
                    disabled={saving}
                    className="btn-secondary px-3 py-1.5 text-xs"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="btn-primary px-3 py-1.5 text-xs"
                  >
                    {saving ? (
                      <>
                        <Spinner className="h-3.5 w-3.5" />
                        Saving...
                      </>
                    ) : (
                      'Save'
                    )}
                  </button>
                </div>
              </div>
            </form>
          ) : (
            <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-relaxed text-ink">
              {comment.content}
            </p>
          )}

          {!editing && (isOwner || isAdmin) && (
            <div className="mt-3 flex flex-wrap items-center gap-1">
              {isOwner && (
                <button
                  type="button"
                  onClick={startEditing}
                  className="rounded-lg px-2 py-1 text-xs font-medium text-muted transition-colors hover:bg-page hover:text-ink"
                >
                  Edit
                </button>
              )}
              {canDelete && (
                <button
                  type="button"
                  onClick={() => setDeleteOpen(true)}
                  className="rounded-lg px-2 py-1 text-xs font-medium text-danger transition-colors hover:bg-danger/10"
                >
                  Delete
                </button>
              )}
              {isAdmin && (
                <button
                  type="button"
                  onClick={handleToggleHidden}
                  disabled={moderating}
                  className="rounded-lg px-2 py-1 text-xs font-medium text-muted transition-colors hover:bg-page hover:text-ink disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {moderating ? 'Updating...' : comment.isHidden ? 'Unhide' : 'Hide'}
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={deleteOpen}
        title="Delete this comment?"
        description="This permanently removes the comment. This action can't be undone."
        confirmLabel="Delete comment"
        cancelLabel="Keep comment"
        onConfirm={handleDelete}
        onCancel={() => {
          if (!deleting) {
            setDeleteOpen(false)
          }
        }}
        busy={deleting}
      />
    </article>
  )
}
