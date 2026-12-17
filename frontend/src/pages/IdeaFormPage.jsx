import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import ErrorState from '../components/ErrorState'
import Spinner from '../components/Spinner'
import StatusBadge from '../components/StatusBadge'
import { ChevronLeftIcon } from '../components/icons'
import { getFieldErrors } from '../api/client'
import { createIdea, getIdea, updateIdea } from '../api/ideas'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { CATEGORIES } from '../utils/constants'
import { validateIdea } from '../utils/validation'
import NotFoundPage from './NotFoundPage'

const EMPTY_VALUES = { title: '', description: '', category: '' }

export default function IdeaFormPage({ mode = 'create' }) {
  const isEdit = mode === 'edit'
  const { id } = useParams()
  const { user } = useAuth()
  const { pushToast } = useToast()
  const navigate = useNavigate()

  const [values, setValues] = useState(EMPTY_VALUES)
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const [idea, setIdea] = useState(null)
  const [loadingIdea, setLoadingIdea] = useState(isEdit)
  const [loadError, setLoadError] = useState(null)
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    if (!isEdit) {
      return undefined
    }

    const controller = new AbortController()
    let active = true

    setLoadingIdea(true)
    setLoadError(null)

    getIdea(id, { signal: controller.signal })
      .then((loadedIdea) => {
        if (!active) {
          return
        }
        setIdea(loadedIdea)
        setValues({
          title: loadedIdea.title ?? '',
          description: loadedIdea.description ?? '',
          category: loadedIdea.category ?? '',
        })
        setErrors({})
        setFormError('')
        setLoadingIdea(false)
      })
      .catch((requestError) => {
        if (!active || requestError?.name === 'AbortError') {
          return
        }
        setLoadError(requestError)
        setLoadingIdea(false)
      })

    return () => {
      active = false
      controller.abort()
    }
  }, [isEdit, id, reloadKey])

  function handleChange(field, value) {
    setValues((current) => ({ ...current, [field]: value }))
    if (errors[field]) {
      setErrors((current) => ({ ...current, [field]: undefined }))
    }
    if (formError) {
      setFormError('')
    }
  }

  function handleBlur(field) {
    const nextErrors = validateIdea(values)
    setErrors((current) => ({ ...current, [field]: nextErrors[field] }))
  }

  async function handleSubmit(event) {
    event.preventDefault()
    const nextErrors = validateIdea(values)
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) {
      pushToast('Please fix the highlighted fields.', 'error')
      return
    }

    setSubmitting(true)
    setFormError('')

    const payload = {
      title: values.title.trim(),
      description: values.description.trim(),
      category: values.category,
    }

    try {
      if (isEdit) {
        await updateIdea(id, payload)
        pushToast('Idea updated and resubmitted for review.', 'success')
      } else {
        await createIdea(payload)
        pushToast('Idea submitted for review.', 'success')
      }
      navigate('/my-ideas')
    } catch (error) {
      let toastMessage = error?.message || 'Could not save your idea. Please try again.'

      if (error?.status === 422) {
        const fieldErrors = getFieldErrors(error)
        const mappedErrors = {}
        if (fieldErrors.title) mappedErrors.title = fieldErrors.title
        if (fieldErrors.description) mappedErrors.description = fieldErrors.description
        if (fieldErrors.category) mappedErrors.category = fieldErrors.category

        if (Object.keys(mappedErrors).length > 0) {
          setErrors((current) => ({ ...current, ...mappedErrors }))
          toastMessage = Object.values(mappedErrors)[0]
        } else if (fieldErrors.body) {
          setFormError(fieldErrors.body)
          toastMessage = fieldErrors.body
        } else {
          setFormError(error.message)
          toastMessage = error.message
        }
      } else if (error?.status === 401) {
        toastMessage = 'Your session has expired. Please log in again.'
        setFormError(toastMessage)
      } else if (error?.status === 403) {
        toastMessage = error.message || 'You can only edit your own ideas.'
        setFormError(toastMessage)
      } else if (error?.status === 404) {
        toastMessage = error.message || 'Idea not found.'
        setFormError(toastMessage)
      } else if (error?.status === 409) {
        toastMessage = error.message || 'This idea can no longer be edited.'
        setFormError(toastMessage)
      } else if (error?.status === 429) {
        toastMessage = error.message || 'Too many attempts. Please try again later.'
        setFormError(toastMessage)
      } else {
        setFormError(toastMessage)
      }

      pushToast(toastMessage, 'error')
    } finally {
      setSubmitting(false)
    }
  }

  if (isEdit) {
    if (loadingIdea) {
      return (
        <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 lg:px-8">
          <div role="status" className="sr-only">
            Loading idea...
          </div>
          <div className="h-4 w-32 animate-pulse rounded bg-ink/5" aria-hidden="true" />
          <div className="mt-6 h-9 w-48 animate-pulse rounded bg-ink/5" aria-hidden="true" />
          <div className="card mt-6 space-y-5 p-6" aria-hidden="true">
            <div className="h-10 w-full animate-pulse rounded-lg bg-ink/5" />
            <div className="h-40 w-full animate-pulse rounded-lg bg-ink/5" />
            <div className="h-10 w-full animate-pulse rounded-lg bg-ink/5" />
          </div>
        </div>
      )
    }

    if (loadError) {
      if (loadError.status === 404 || loadError.status === 400) {
        return (
          <NotFoundPage
            title="Idea not found"
            message="We couldn't find this idea, or it isn't available to you."
          />
        )
      }

      return (
        <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 lg:px-8">
          <ErrorState
            title="Couldn't load this idea"
            message={loadError.message}
            onRetry={() => setReloadKey((key) => key + 1)}
          />
        </div>
      )
    }

    if (idea && idea.author?.id !== user?.id) {
      return (
        <section className="mx-auto max-w-xl px-4 py-16 sm:px-6">
          <div className="card p-6 text-center">
            <h1 className="text-xl font-semibold tracking-tight text-ink">
              You can&apos;t edit this idea
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-muted">
              Only the author can edit an idea. You can still view its details.
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-3">
              <Link to={`/ideas/${idea.id}`} className="btn-primary">
                View idea
              </Link>
              <Link to="/my-ideas" className="btn-secondary">
                Back to My Ideas
              </Link>
            </div>
          </div>
        </section>
      )
    }

    if (idea && idea.status === 'archived') {
      return (
        <section className="mx-auto max-w-xl px-4 py-16 sm:px-6">
          <div className="card p-6 text-center">
            <h1 className="text-xl font-semibold tracking-tight text-ink">
              This idea can&apos;t be edited
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-muted">
              Archived ideas are locked by an admin. You can view the idea or withdraw it from My
              Ideas.
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-3">
              <Link to="/my-ideas" className="btn-primary">
                Back to My Ideas
              </Link>
              <Link to={`/ideas/${idea.id}`} className="btn-secondary">
                View idea
              </Link>
            </div>
          </div>
        </section>
      )
    }
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 lg:px-8">
      <Link
        to="/my-ideas"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-muted transition-colors hover:text-ink"
      >
        <ChevronLeftIcon className="h-4 w-4" />
        Back to My Ideas
      </Link>

      <div className="mt-4">
        <h1 className="text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
          {isEdit ? 'Edit Idea' : 'Propose an Idea'}
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">
          {isEdit
            ? 'Update your submission. Saving sends it back to the admins for review.'
            : 'Share a project, event, or improvement for the CSCC Tech Department. An admin will review it before it appears on the public feed.'}
        </p>
      </div>

      {isEdit && idea && (
        <div className="mt-5 flex flex-wrap items-center gap-2">
          <StatusBadge status={idea.status} />
          {idea.isFeatured && <StatusBadge featured />}
          <span className="inline-flex items-center rounded-full bg-accent/10 px-2.5 py-1 text-xs font-medium text-accent">
            {idea.category}
          </span>
        </div>
      )}

      {isEdit && idea?.status === 'approved' && (
        <div className="mt-4 rounded-xl border border-warning/30 bg-warning/10 p-4 text-sm leading-relaxed text-ink">
          This idea is currently live on the public feed. Saving changes will send it back for
          review and remove it from the feed until an admin approves it again. Existing votes and
          comments are kept.
        </div>
      )}

      {isEdit && idea?.status === 'rejected' && (
        <div className="mt-4 rounded-xl border border-danger/30 bg-danger/10 p-4">
          <h2 className="text-sm font-semibold text-ink">Rejection reason</h2>
          <p className="mt-1.5 whitespace-pre-wrap break-words text-sm leading-relaxed text-ink">
            {idea.rejectionReason || 'No reason was provided.'}
          </p>
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="card mt-6 p-6 sm:p-8">
        {formError && (
          <div
            role="alert"
            className="mb-5 rounded-lg border border-danger/30 bg-danger/10 px-3.5 py-3 text-sm text-ink"
          >
            {formError}
          </div>
        )}

        <div className="space-y-5">
          <div>
            <div className="flex items-baseline justify-between gap-3">
              <label htmlFor="idea-title" className="label mb-0">
                Title
              </label>
              <span className="text-xs text-muted">{values.title.length}/150</span>
            </div>
            <input
              id="idea-title"
              name="title"
              type="text"
              value={values.title}
              onChange={(event) => handleChange('title', event.target.value)}
              onBlur={() => handleBlur('title')}
              maxLength={150}
              placeholder="e.g. Monthly Community Hackathon"
              className={`input mt-1.5 ${errors.title ? 'input-error' : ''}`}
              aria-invalid={Boolean(errors.title)}
              aria-describedby={errors.title ? 'idea-title-error' : 'idea-title-hint'}
            />
            {errors.title ? (
              <p id="idea-title-error" className="mt-1.5 text-sm text-danger">
                {errors.title}
              </p>
            ) : (
              <p id="idea-title-hint" className="mt-1.5 text-xs text-muted">
                Keep it short and descriptive (1-150 characters).
              </p>
            )}
          </div>

          <div>
            <div className="flex items-baseline justify-between gap-3">
              <label htmlFor="idea-description" className="label mb-0">
                Description
              </label>
              <span className="text-xs text-muted">{values.description.length}/5000</span>
            </div>
            <textarea
              id="idea-description"
              name="description"
              rows={8}
              value={values.description}
              onChange={(event) => handleChange('description', event.target.value)}
              onBlur={() => handleBlur('description')}
              maxLength={5000}
              placeholder="Describe the idea, who it's for, and what it would involve..."
              className={`input mt-1.5 resize-y ${errors.description ? 'input-error' : ''}`}
              aria-invalid={Boolean(errors.description)}
              aria-describedby={
                errors.description ? 'idea-description-error' : 'idea-description-hint'
              }
            />
            {errors.description ? (
              <p id="idea-description-error" className="mt-1.5 text-sm text-danger">
                {errors.description}
              </p>
            ) : (
              <p id="idea-description-hint" className="mt-1.5 text-xs text-muted">
                Explain the goal, audience, and how the club could make it happen (1-5000
                characters).
              </p>
            )}
          </div>

          <div>
            <label htmlFor="idea-category" className="label">
              Category
            </label>
            <select
              id="idea-category"
              name="category"
              value={values.category}
              onChange={(event) => handleChange('category', event.target.value)}
              onBlur={() => handleBlur('category')}
              className={`input ${errors.category ? 'input-error' : ''}`}
              aria-invalid={Boolean(errors.category)}
              aria-describedby={errors.category ? 'idea-category-error' : 'idea-category-hint'}
            >
              <option value="" disabled>
                Choose a category
              </option>
              {CATEGORIES.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>
            {errors.category ? (
              <p id="idea-category-error" className="mt-1.5 text-sm text-danger">
                {errors.category}
              </p>
            ) : (
              <p id="idea-category-hint" className="mt-1.5 text-xs text-muted">
                Pick the option that best fits your idea.
              </p>
            )}
          </div>
        </div>

        <div className="mt-6 rounded-lg border border-accent/20 bg-accent/5 px-4 py-3 text-xs leading-relaxed text-muted">
          {isEdit
            ? 'Editing an idea resubmits it for admin review and resets its published status. Existing votes and comments are kept.'
            : 'New ideas start as pending until an admin approves them. You can track the status in My Ideas.'}
        </div>

        <div className="mt-6 flex flex-col-reverse gap-3 border-t border-line pt-5 sm:flex-row sm:justify-end">
          <Link to="/my-ideas" className="btn-secondary">
            Cancel
          </Link>
          <button type="submit" disabled={submitting} className="btn-primary">
            {submitting ? (
              <>
                <Spinner className="h-4 w-4" />
                {isEdit ? 'Saving...' : 'Submitting...'}
              </>
            ) : isEdit ? (
              'Save & resubmit'
            ) : (
              'Submit idea'
            )}
          </button>
        </div>
      </form>
    </div>
  )
}
