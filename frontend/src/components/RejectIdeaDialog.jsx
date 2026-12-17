import { useEffect, useId, useRef, useState } from 'react'
import Spinner from './Spinner'
import { validateRejectionReason } from '../utils/validation'

export default function RejectIdeaDialog({
  open,
  idea,
  onConfirm,
  onCancel,
  busy = false,
  fieldError = '',
  serverError = '',
  onClearErrors,
}) {
  const titleId = useId()
  const descriptionId = useId()
  const textareaId = useId()
  const dialogRef = useRef(null)
  const textareaRef = useRef(null)
  const onCancelRef = useRef(onCancel)
  const busyRef = useRef(busy)

  const [reason, setReason] = useState('')
  const [localError, setLocalError] = useState('')

  useEffect(() => {
    onCancelRef.current = onCancel
    busyRef.current = busy
  })

  useEffect(() => {
    if (!open) {
      return
    }
    setReason('')
    setLocalError('')
  }, [open, idea?.id])

  useEffect(() => {
    if (!open) {
      return undefined
    }

    const previouslyFocused = document.activeElement
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    textareaRef.current?.focus()

    function handleKeyDown(event) {
      if (event.key === 'Escape' && !busyRef.current) {
        event.preventDefault()
        onCancelRef.current?.()
        return
      }

      if (event.key === 'Tab') {
        const focusable = dialogRef.current?.querySelectorAll(
          'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
        )
        if (!focusable || focusable.length === 0) {
          return
        }
        const first = focusable[0]
        const last = focusable[focusable.length - 1]

        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault()
          last.focus()
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault()
          first.focus()
        }
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      document.body.style.overflow = previousOverflow
      if (previouslyFocused instanceof HTMLElement) {
        previouslyFocused.focus()
      }
    }
  }, [open])

  if (!open || !idea) {
    return null
  }

  const displayedFieldError = localError || fieldError

  function handleReasonChange(event) {
    setReason(event.target.value)
    if (localError) {
      setLocalError('')
    }
    if (fieldError || serverError) {
      onClearErrors?.()
    }
  }

  function handleSubmit(event) {
    event.preventDefault()
    if (busy) {
      return
    }
    const validationError = validateRejectionReason(reason)
    if (validationError) {
      setLocalError(validationError)
      textareaRef.current?.focus()
      return
    }
    onConfirm(reason.trim())
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-ink/50"
        aria-hidden="true"
        onClick={() => {
          if (!busy) {
            onCancel?.()
          }
        }}
      />
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descriptionId}
        className="card relative z-10 w-full max-w-lg p-6 shadow-lg"
      >
        <h2 id={titleId} className="text-lg font-semibold tracking-tight text-ink">
          Reject this idea?
        </h2>
        <p id={descriptionId} className="mt-2 break-words text-sm leading-relaxed text-muted">
          Rejecting <span className="font-medium text-ink">&ldquo;{idea.title}&rdquo;</span> will
          send it back to its author with your feedback so they can edit and resubmit it.
        </p>

        <form onSubmit={handleSubmit} noValidate className="mt-5">
          {serverError && (
            <div
              role="alert"
              className="mb-4 rounded-lg border border-danger/30 bg-danger/10 px-3.5 py-2.5 text-sm text-ink"
            >
              {serverError}
            </div>
          )}

          <div>
            <div className="flex items-baseline justify-between gap-3">
              <label htmlFor={textareaId} className="label mb-0">
                Rejection reason <span className="text-danger">*</span>
              </label>
              <span className="text-xs text-muted">{reason.length}/2000</span>
            </div>
            <textarea
              ref={textareaRef}
              id={textareaId}
              name="reason"
              rows={4}
              maxLength={2000}
              value={reason}
              onChange={handleReasonChange}
              disabled={busy}
              placeholder="Explain what needs to change or why this idea is being rejected..."
              className={`input mt-1.5 resize-y ${displayedFieldError ? 'input-error' : ''}`}
              aria-invalid={Boolean(displayedFieldError)}
              aria-describedby={
                displayedFieldError ? `${textareaId}-error` : `${textareaId}-hint`
              }
            />
            {displayedFieldError ? (
              <p id={`${textareaId}-error`} className="mt-1.5 text-sm text-danger">
                {displayedFieldError}
              </p>
            ) : (
              <p id={`${textareaId}-hint`} className="mt-1.5 text-xs text-muted">
                Required (1-2000 characters). Visible to the author in My Ideas.
              </p>
            )}
          </div>

          <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button type="button" onClick={onCancel} disabled={busy} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={busy} className="btn-danger">
              {busy ? (
                <>
                  <Spinner className="h-4 w-4" />
                  Rejecting...
                </>
              ) : (
                'Reject idea'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
