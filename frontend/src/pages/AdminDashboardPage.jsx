import { useCallback, useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import AdminIdeaCard from '../components/AdminIdeaCard'
import ConfirmDialog from '../components/ConfirmDialog'
import EmptyState from '../components/EmptyState'
import ErrorState from '../components/ErrorState'
import RejectIdeaDialog from '../components/RejectIdeaDialog'
import Spinner from '../components/Spinner'
import { CheckCircleIcon, LightbulbIcon } from '../components/icons'
import {
  approveIdea,
  archiveIdea,
  getAdminIdeas,
  pinIdea,
  rejectIdea,
  restoreIdea,
  unpinIdea,
} from '../api/admin'
import { getFieldErrors } from '../api/client'
import { useToast } from '../context/ToastContext'
import { IDEA_STATUSES, STATUS_LABELS } from '../utils/constants'

const EMPTY_QUEUES = {
  pending: null,
  approved: null,
  rejected: null,
  archived: null,
}

const INITIAL_LOADING = {
  pending: true,
  approved: true,
  rejected: true,
  archived: true,
}

const EMPTY_ERRORS = {
  pending: null,
  approved: null,
  rejected: null,
  archived: null,
}

const QUEUE_DESCRIPTIONS = {
  pending: 'Submissions waiting for admin review before appearing on the public feed.',
  approved: 'Live ideas visible on the public feed. You can pin featured ideas or archive posts.',
  rejected: 'Submissions sent back to their authors with a rejection reason.',
  archived: 'Unpublished ideas hidden from the public feed. You can restore them at any time.',
}

const EMPTY_COPY = {
  pending: {
    title: 'Review queue is clear',
    description: 'No ideas are waiting for review right now.',
    icon: CheckCircleIcon,
  },
  approved: {
    title: 'No approved ideas yet',
    description: 'Approved ideas will appear here so you can pin featured posts or archive them.',
    icon: LightbulbIcon,
  },
  rejected: {
    title: 'No rejected ideas',
    description: 'Ideas rejected with feedback appear here until their authors edit and resubmit them.',
    icon: LightbulbIcon,
  },
  archived: {
    title: 'No archived ideas',
    description: 'Archived ideas are hidden from the public feed and can be restored here later.',
    icon: LightbulbIcon,
  },
}

function sortAdminIdeas(list) {
  return [...list].sort((a, b) => {
    const timeDiff = new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    if (Number.isFinite(timeDiff) && timeDiff !== 0) {
      return timeDiff
    }
    return (b.id ?? 0) - (a.id ?? 0)
  })
}

function resolveAdminErrorMessage(error, fallback) {
  if (!error) {
    return fallback
  }
  if (error.status === 401) {
    return 'Your session has expired. Please log in again.'
  }
  if (error.status === 403) {
    return error.message || 'Admin access is required to perform this action.'
  }
  if (error.status === 404) {
    return error.message || 'This idea could not be found. It may have been withdrawn.'
  }
  if (error.status === 409) {
    return error.message || 'This idea changed status and that action is no longer valid.'
  }
  if (error.status === 422) {
    const fieldErrors = getFieldErrors(error)
    return (
      fieldErrors.reason ||
      fieldErrors.status ||
      fieldErrors.body ||
      error.message ||
      'Validation failed. Please check your input.'
    )
  }
  if (error.status === 429) {
    return error.message || 'Too many attempts. Please wait a moment and try again.'
  }
  return error.message || fallback
}

export default function AdminDashboardPage() {
  const { pushToast } = useToast()
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()

  const rawStatus = searchParams.get('status') ?? 'pending'
  const activeStatus = IDEA_STATUSES.includes(rawStatus) ? rawStatus : 'pending'

  const [ideasByStatus, setIdeasByStatus] = useState(EMPTY_QUEUES)
  const [loadingByStatus, setLoadingByStatus] = useState(INITIAL_LOADING)
  const [errorByStatus, setErrorByStatus] = useState(EMPTY_ERRORS)
  const [reloadKey, setReloadKey] = useState(0)
  const [refreshingAll, setRefreshingAll] = useState(false)

  const [busyIdeaActions, setBusyIdeaActions] = useState({})
  const [rejectTarget, setRejectTarget] = useState(null)
  const [rejecting, setRejecting] = useState(false)
  const [rejectFieldError, setRejectFieldError] = useState('')
  const [rejectServerError, setRejectServerError] = useState('')

  const [archiveTarget, setArchiveTarget] = useState(null)
  const [archiving, setArchiving] = useState(false)

  const loadAllQueues = useCallback(
    async ({ signal, showSkeleton = false } = {}) => {
      if (showSkeleton) {
        setLoadingByStatus({ ...INITIAL_LOADING })
        setErrorByStatus({ ...EMPTY_ERRORS })
      } else {
        setRefreshingAll(true)
      }

      const results = await Promise.allSettled(
        IDEA_STATUSES.map((status) => getAdminIdeas(status, { signal })),
      )

      if (signal?.aborted) {
        return
      }

      let forbiddenError = null
      const nextIdeas = {}
      const nextErrors = {}

      IDEA_STATUSES.forEach((status, index) => {
        const result = results[index]
        if (result.status === 'fulfilled') {
          nextIdeas[status] = result.value
          nextErrors[status] = null
        } else {
          if (result.reason?.name === 'AbortError') {
            return
          }
          nextErrors[status] = result.reason
          if (result.reason?.status === 403 && !forbiddenError) {
            forbiddenError = result.reason
          }
        }
      })

      if (forbiddenError) {
        pushToast(resolveAdminErrorMessage(forbiddenError, 'Admin access is required.'), 'error')
        navigate('/403', { replace: true })
        return
      }

      setIdeasByStatus((current) => ({ ...current, ...nextIdeas }))
      setErrorByStatus((current) => ({ ...current, ...nextErrors }))
      setLoadingByStatus({
        pending: false,
        approved: false,
        rejected: false,
        archived: false,
      })
      setRefreshingAll(false)
    },
    [navigate, pushToast],
  )

  useEffect(() => {
    const controller = new AbortController()
    loadAllQueues({ signal: controller.signal, showSkeleton: true })
    return () => {
      controller.abort()
    }
  }, [loadAllQueues, reloadKey])

  const loadSingleQueue = useCallback(
    async (status, { signal, showLoading = false } = {}) => {
      if (showLoading) {
        setLoadingByStatus((current) => ({ ...current, [status]: true }))
        setErrorByStatus((current) => ({ ...current, [status]: null }))
      }

      try {
        const list = await getAdminIdeas(status, { signal })
        if (signal?.aborted) {
          return
        }
        setIdeasByStatus((current) => ({ ...current, [status]: list }))
        setErrorByStatus((current) => ({ ...current, [status]: null }))
        setLoadingByStatus((current) => ({ ...current, [status]: false }))
      } catch (error) {
        if (signal?.aborted || error?.name === 'AbortError') {
          return
        }
        if (error?.status === 403) {
          pushToast(resolveAdminErrorMessage(error, 'Admin access is required.'), 'error')
          navigate('/403', { replace: true })
          return
        }
        setErrorByStatus((current) => ({ ...current, [status]: error }))
        setLoadingByStatus((current) => ({ ...current, [status]: false }))
      }
    },
    [navigate, pushToast],
  )

  function handleSelectStatus(nextStatus) {
    setSearchParams(
      (current) => {
        const next = new URLSearchParams(current)
        if (nextStatus === 'pending') {
          next.delete('status')
        } else {
          next.set('status', nextStatus)
        }
        return next
      },
      { replace: true },
    )

    const hasCachedList = Array.isArray(ideasByStatus[nextStatus])
    loadSingleQueue(nextStatus, { showLoading: !hasCachedList })
  }

  function syncIdeaAcrossQueues(updatedIdea) {
    setIdeasByStatus((current) => {
      const next = { ...current }
      IDEA_STATUSES.forEach((status) => {
        const list = current[status]
        if (!Array.isArray(list)) {
          return
        }
        if (status === updatedIdea.status) {
          const exists = list.some((item) => item.id === updatedIdea.id)
          next[status] = exists
            ? list.map((item) => (item.id === updatedIdea.id ? updatedIdea : item))
            : sortAdminIdeas([updatedIdea, ...list])
        } else {
          next[status] = list.filter((item) => item.id !== updatedIdea.id)
        }
      })
      return next
    })
  }

  function removeIdeaFromQueues(ideaId) {
    setIdeasByStatus((current) => {
      const next = { ...current }
      IDEA_STATUSES.forEach((status) => {
        if (Array.isArray(current[status])) {
          next[status] = current[status].filter((item) => item.id !== ideaId)
        }
      })
      return next
    })
  }

  function handleActionError(error, ideaId, fallbackMessage) {
    const message = resolveAdminErrorMessage(error, fallbackMessage)

    if (error?.status === 403) {
      pushToast(message, 'error')
      navigate('/403', { replace: true })
      return message
    }

    if (error?.status === 404) {
      removeIdeaFromQueues(ideaId)
    } else if (error?.status === 409) {
      loadAllQueues({ showSkeleton: false })
    }

    pushToast(message, 'error')
    return message
  }

  async function runCardAction(idea, actionName, requestFn, successMessage, fallbackError) {
    setBusyIdeaActions((current) => ({ ...current, [idea.id]: actionName }))
    try {
      const updated = await requestFn(idea.id)
      syncIdeaAcrossQueues(updated)
      pushToast(successMessage, 'success')
    } catch (error) {
      handleActionError(error, idea.id, fallbackError)
    } finally {
      setBusyIdeaActions((current) => {
        const next = { ...current }
        delete next[idea.id]
        return next
      })
    }
  }

  function handleApprove(idea) {
    runCardAction(
      idea,
      'approve',
      approveIdea,
      'Idea approved and published to the feed.',
      'Could not approve this idea. Please try again.',
    )
  }

  function handlePin(idea) {
    runCardAction(
      idea,
      'pin',
      pinIdea,
      'Idea pinned to the top of the feed.',
      'Could not pin this idea. Please try again.',
    )
  }

  function handleUnpin(idea) {
    runCardAction(
      idea,
      'unpin',
      unpinIdea,
      'Idea unpinned from featured posts.',
      'Could not unpin this idea. Please try again.',
    )
  }

  function handleRestore(idea) {
    runCardAction(
      idea,
      'restore',
      restoreIdea,
      'Idea restored to the public feed.',
      'Could not restore this idea. Please try again.',
    )
  }

  function openRejectDialog(idea) {
    setRejectFieldError('')
    setRejectServerError('')
    setRejectTarget(idea)
  }

  async function handleConfirmReject(reason) {
    if (!rejectTarget) {
      return
    }

    const target = rejectTarget
    setRejecting(true)
    setRejectFieldError('')
    setRejectServerError('')

    try {
      const updated = await rejectIdea(target.id, reason)
      syncIdeaAcrossQueues(updated)
      setRejectTarget(null)
      pushToast('Idea rejected and feedback sent to the author.', 'success')
    } catch (error) {
      if (error?.status === 422) {
        const fieldErrors = getFieldErrors(error)
        if (fieldErrors.reason) {
          setRejectFieldError(fieldErrors.reason)
          pushToast(fieldErrors.reason, 'error')
        } else if (fieldErrors.body) {
          setRejectServerError(fieldErrors.body)
          pushToast(fieldErrors.body, 'error')
        } else {
          const message = error.message || 'Please enter a valid rejection reason.'
          setRejectServerError(message)
          pushToast(message, 'error')
        }
      } else {
        const message = handleActionError(
          error,
          target.id,
          'Could not reject this idea. Please try again.',
        )
        if (error?.status === 404 || error?.status === 409) {
          setRejectTarget(null)
        } else {
          setRejectServerError(message)
        }
      }
    } finally {
      setRejecting(false)
    }
  }

  async function handleConfirmArchive() {
    if (!archiveTarget) {
      return
    }

    const target = archiveTarget
    setArchiving(true)

    try {
      const updated = await archiveIdea(target.id)
      syncIdeaAcrossQueues(updated)
      setArchiveTarget(null)
      pushToast('Idea archived and removed from the public feed.', 'success')
    } catch (error) {
      setArchiveTarget(null)
      handleActionError(error, target.id, 'Could not archive this idea. Please try again.')
    } finally {
      setArchiving(false)
    }
  }

  function handleTabKeyDown(event, index) {
    let nextIndex = null
    if (event.key === 'ArrowRight') {
      nextIndex = (index + 1) % IDEA_STATUSES.length
    } else if (event.key === 'ArrowLeft') {
      nextIndex = (index - 1 + IDEA_STATUSES.length) % IDEA_STATUSES.length
    } else if (event.key === 'Home') {
      nextIndex = 0
    } else if (event.key === 'End') {
      nextIndex = IDEA_STATUSES.length - 1
    }

    if (nextIndex === null) {
      return
    }

    event.preventDefault()
    const nextStatus = IDEA_STATUSES[nextIndex]
    handleSelectStatus(nextStatus)
    document.getElementById(`admin-tab-${nextStatus}`)?.focus()
  }

  const activeIdeas = ideasByStatus[activeStatus]
  const activeLoading = loadingByStatus[activeStatus] && !Array.isArray(activeIdeas)
  const activeError = errorByStatus[activeStatus]
  const emptyConfig = EMPTY_COPY[activeStatus] ?? EMPTY_COPY.pending
  const EmptyIcon = emptyConfig.icon

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
            Admin Dashboard
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">
            Review submitted ideas, pin featured posts to the public feed, and archive or restore
            ideas. Open any idea&apos;s details page to hide or delete comments.
          </p>
        </div>
        <button
          type="button"
          onClick={() => loadAllQueues({ showSkeleton: false })}
          disabled={refreshingAll}
          className="btn-secondary shrink-0"
        >
          {refreshingAll ? (
            <>
              <Spinner className="h-4 w-4" />
              Refreshing...
            </>
          ) : (
            'Refresh'
          )}
        </button>
      </div>

      <div
        className="mt-6 flex flex-wrap gap-2"
        role="tablist"
        aria-label="Filter admin ideas by status"
      >
        {IDEA_STATUSES.map((status, index) => {
          const active = activeStatus === status
          const count = Array.isArray(ideasByStatus[status])
            ? ideasByStatus[status].length
            : null

          return (
            <button
              key={status}
              id={`admin-tab-${status}`}
              type="button"
              role="tab"
              aria-selected={active}
              aria-controls="admin-queue-panel"
              tabIndex={active ? 0 : -1}
              onClick={() => handleSelectStatus(status)}
              onKeyDown={(event) => handleTabKeyDown(event, index)}
              className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors ${
                active
                  ? 'border-accent bg-accent text-surface'
                  : 'border-line bg-surface text-muted hover:border-accent/40 hover:text-ink'
              }`}
            >
              {STATUS_LABELS[status]}
              {count !== null && (
                <span
                  className={`rounded-full px-1.5 py-0.5 text-xs font-semibold ${
                    active ? 'bg-surface/20 text-surface' : 'bg-ink/5 text-muted'
                  }`}
                >
                  {count}
                </span>
              )}
            </button>
          )
        })}
      </div>

      <p className="mt-4 text-sm text-muted">{QUEUE_DESCRIPTIONS[activeStatus]}</p>

      <div
        id="admin-queue-panel"
        role="tabpanel"
        aria-labelledby={`admin-tab-${activeStatus}`}
        className="mt-4"
      >
        {activeLoading && (
          <div className="space-y-4">
            <div role="status" className="sr-only">
              Loading {STATUS_LABELS[activeStatus].toLowerCase()} ideas...
            </div>
            {[0, 1].map((key) => (
              <div key={key} className="card p-6" aria-hidden="true">
                <div className="flex gap-2">
                  <div className="h-6 w-24 animate-pulse rounded-full bg-ink/5" />
                  <div className="h-6 w-20 animate-pulse rounded-full bg-ink/5" />
                </div>
                <div className="mt-4 h-6 w-2/3 animate-pulse rounded bg-ink/5" />
                <div className="mt-3 flex items-center gap-3">
                  <div className="h-8 w-8 animate-pulse rounded-full bg-ink/5" />
                  <div className="h-3.5 w-36 animate-pulse rounded bg-ink/5" />
                </div>
                <div className="mt-4 space-y-2">
                  <div className="h-3.5 w-full animate-pulse rounded bg-ink/5" />
                  <div className="h-3.5 w-5/6 animate-pulse rounded bg-ink/5" />
                  <div className="h-3.5 w-2/3 animate-pulse rounded bg-ink/5" />
                </div>
              </div>
            ))}
          </div>
        )}

        {!activeLoading && activeError && (
          <ErrorState
            title={`Couldn't load ${STATUS_LABELS[activeStatus].toLowerCase()} ideas`}
            message={resolveAdminErrorMessage(
              activeError,
              'Unable to load ideas for this queue. Please try again.',
            )}
            onRetry={() => {
              if (!Array.isArray(ideasByStatus[activeStatus])) {
                loadSingleQueue(activeStatus, { showLoading: true })
              } else {
                setReloadKey((key) => key + 1)
              }
            }}
          />
        )}

        {!activeLoading && !activeError && Array.isArray(activeIdeas) && activeIdeas.length === 0 && (
          <EmptyState
            icon={<EmptyIcon className="h-6 w-6" />}
            title={emptyConfig.title}
            description={emptyConfig.description}
          />
        )}

        {!activeLoading && !activeError && Array.isArray(activeIdeas) && activeIdeas.length > 0 && (
          <div className="space-y-4">
            {activeIdeas.map((idea) => (
              <AdminIdeaCard
                key={idea.id}
                idea={idea}
                busyAction={busyIdeaActions[idea.id] ?? ''}
                onApprove={handleApprove}
                onReject={openRejectDialog}
                onPin={handlePin}
                onUnpin={handleUnpin}
                onArchive={(item) => setArchiveTarget(item)}
                onRestore={handleRestore}
              />
            ))}
          </div>
        )}
      </div>

      <RejectIdeaDialog
        open={Boolean(rejectTarget)}
        idea={rejectTarget}
        busy={rejecting}
        fieldError={rejectFieldError}
        serverError={rejectServerError}
        onClearErrors={() => {
          setRejectFieldError('')
          setRejectServerError('')
        }}
        onConfirm={handleConfirmReject}
        onCancel={() => {
          if (!rejecting) {
            setRejectTarget(null)
            setRejectFieldError('')
            setRejectServerError('')
          }
        }}
      />

      <ConfirmDialog
        open={Boolean(archiveTarget)}
        title="Archive this idea?"
        description={
          archiveTarget
            ? `"${archiveTarget.title}" will be removed from the public feed and will no longer accept votes or comments. You can restore it later from the Archived tab.`
            : ''
        }
        confirmLabel="Archive idea"
        cancelLabel="Keep published"
        onConfirm={handleConfirmArchive}
        onCancel={() => {
          if (!archiving) {
            setArchiveTarget(null)
          }
        }}
        busy={archiving}
      />
    </div>
  )
}
