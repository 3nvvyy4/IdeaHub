import { useEffect, useState } from 'react'
import Avatar from '../components/Avatar'
import ErrorState from '../components/ErrorState'
import Spinner from '../components/Spinner'
import { getFieldErrors } from '../api/client'
import { getProfile, updateProfile } from '../api/profile'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { formatDate } from '../utils/format'
import { validateProfile } from '../utils/validation'

const EMPTY_VALUES = { username: '', fullName: '', bio: '', avatarUrl: '' }

function toFormValues(profile) {
  return {
    username: profile.username ?? '',
    fullName: profile.fullName ?? '',
    bio: profile.bio ?? '',
    avatarUrl: profile.avatarUrl ?? '',
  }
}

function normalizeValues(values) {
  return {
    username: values.username.trim().toLowerCase(),
    fullName: values.fullName.trim(),
    bio: values.bio.trim(),
    avatarUrl: values.avatarUrl.trim(),
  }
}

function buildPayload(values, profile) {
  const current = normalizeValues(values)
  const original = normalizeValues(toFormValues(profile))
  const payload = {}

  if (current.username !== original.username) {
    payload.username = current.username
  }
  if (current.fullName !== original.fullName) {
    payload.fullName = current.fullName || null
  }
  if (current.bio !== original.bio) {
    payload.bio = current.bio || null
  }
  if (current.avatarUrl !== original.avatarUrl) {
    payload.avatarUrl = current.avatarUrl || null
  }

  return payload
}

export default function ProfilePage() {
  const { refresh } = useAuth()
  const { pushToast } = useToast()

  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState(null)
  const [reloadKey, setReloadKey] = useState(0)

  const [values, setValues] = useState(EMPTY_VALUES)
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    const controller = new AbortController()
    let active = true

    setLoading(true)
    setLoadError(null)

    getProfile({ signal: controller.signal })
      .then((profileData) => {
        if (!active) {
          return
        }
        setProfile(profileData)
        setValues(toFormValues(profileData))
        setErrors({})
        setFormError('')
        setLoading(false)
      })
      .catch((requestError) => {
        if (!active || requestError?.name === 'AbortError') {
          return
        }
        setLoadError(requestError)
        setLoading(false)
      })

    return () => {
      active = false
      controller.abort()
    }
  }, [reloadKey])

  const dirty = Boolean(profile && Object.keys(buildPayload(values, profile)).length > 0)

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
    const nextErrors = validateProfile(values)
    setErrors((current) => ({ ...current, [field]: nextErrors[field] }))
  }

  function handleReset() {
    if (!profile) {
      return
    }
    setValues(toFormValues(profile))
    setErrors({})
    setFormError('')
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (!profile) {
      return
    }

    const nextErrors = validateProfile(values)
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) {
      pushToast('Please fix the highlighted fields.', 'error')
      return
    }

    const payload = buildPayload(values, profile)
    if (Object.keys(payload).length === 0) {
      pushToast('No changes to save.', 'info')
      return
    }

    setSaving(true)
    setFormError('')

    try {
      const updated = await updateProfile(payload)
      setProfile(updated)
      setValues(toFormValues(updated))
      setErrors({})
      setFormError('')
      pushToast('Profile updated.', 'success')
      try {
        await refresh()
      } catch {
        // The profile save succeeded; a failed session refresh is not fatal.
      }
    } catch (error) {
      let toastMessage = error?.message || 'Could not update your profile. Please try again.'

      if (error?.status === 409) {
        if (error.code === 'USERNAME_TAKEN') {
          setErrors((current) => ({ ...current, username: error.message }))
        } else {
          setFormError(error.message)
        }
        toastMessage = error.message || 'That username is already taken.'
      } else if (error?.status === 422) {
        const fieldErrors = getFieldErrors(error)
        const mappedErrors = {}
        if (fieldErrors.username) mappedErrors.username = fieldErrors.username
        if (fieldErrors.fullName) mappedErrors.fullName = fieldErrors.fullName
        if (fieldErrors.bio) mappedErrors.bio = fieldErrors.bio
        if (fieldErrors.avatarUrl) mappedErrors.avatarUrl = fieldErrors.avatarUrl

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
        toastMessage = 'Please log in to update your profile.'
        setFormError(toastMessage)
      } else if (error?.status === 403) {
        toastMessage = error.message || 'You are not allowed to update this profile.'
        setFormError(toastMessage)
      } else if (error?.status === 429) {
        toastMessage = error.message || 'Too many attempts. Please try again later.'
        setFormError(toastMessage)
      } else {
        setFormError(toastMessage)
      }

      pushToast(toastMessage, 'error')
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
        <div role="status" className="sr-only">
          Loading your profile...
        </div>
        <div className="h-8 w-40 animate-pulse rounded bg-ink/5" aria-hidden="true" />
        <div className="mt-2 h-4 w-72 max-w-full animate-pulse rounded bg-ink/5" aria-hidden="true" />
        <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_18rem]" aria-hidden="true">
          <div className="card space-y-5 p-6 sm:p-8">
            <div className="h-10 w-full animate-pulse rounded-lg bg-ink/5" />
            <div className="h-10 w-full animate-pulse rounded-lg bg-ink/5" />
            <div className="h-28 w-full animate-pulse rounded-lg bg-ink/5" />
            <div className="h-10 w-full animate-pulse rounded-lg bg-ink/5" />
          </div>
          <div className="card h-fit space-y-4 p-5">
            <div className="mx-auto h-12 w-12 animate-pulse rounded-full bg-ink/5" />
            <div className="mx-auto h-4 w-28 animate-pulse rounded bg-ink/5" />
            <div className="h-4 w-full animate-pulse rounded bg-ink/5" />
          </div>
        </div>
      </div>
    )
  }

  if (loadError) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
        <ErrorState
          title="Couldn't load your profile"
          message={loadError.message}
          onRetry={() => setReloadKey((key) => key + 1)}
        />
      </div>
    )
  }

  if (!profile) {
    return null
  }

  const previewDisplayName = values.fullName.trim() || values.username.trim() || profile.username
  const previewUsername = (values.username.trim() || profile.username).toLowerCase()

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-ink sm:text-3xl">Profile</h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">
          Manage how you appear on IdeaHub. Your email and role can&apos;t be changed here.
        </p>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_18rem]">
        <form onSubmit={handleSubmit} noValidate className="card min-w-0 p-6 sm:p-8">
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
                <label htmlFor="profile-username" className="label mb-0">
                  Username
                </label>
                <span className="text-xs text-muted">{values.username.length}/30</span>
              </div>
              <input
                id="profile-username"
                name="username"
                type="text"
                autoComplete="username"
                value={values.username}
                onChange={(event) => handleChange('username', event.target.value)}
                onBlur={() => handleBlur('username')}
                maxLength={30}
                placeholder="e.g. ahmed"
                className={`input mt-1.5 ${errors.username ? 'input-error' : ''}`}
                aria-invalid={Boolean(errors.username)}
                aria-describedby={
                  errors.username ? 'profile-username-error' : 'profile-username-hint'
                }
              />
              {errors.username ? (
                <p id="profile-username-error" className="mt-1.5 text-sm text-danger">
                  {errors.username}
                </p>
              ) : (
                <p id="profile-username-hint" className="mt-1.5 text-xs text-muted">
                  3-30 characters: letters, numbers, dots, underscores, and hyphens. Shown as
                  @{previewUsername}.
                </p>
              )}
            </div>

            <div>
              <div className="flex items-baseline justify-between gap-3">
                <label htmlFor="profile-full-name" className="label mb-0">
                  Full name <span className="font-normal text-muted">(optional)</span>
                </label>
                <span className="text-xs text-muted">{values.fullName.length}/100</span>
              </div>
              <input
                id="profile-full-name"
                name="fullName"
                type="text"
                autoComplete="name"
                value={values.fullName}
                onChange={(event) => handleChange('fullName', event.target.value)}
                onBlur={() => handleBlur('fullName')}
                maxLength={100}
                placeholder="Your display name"
                className={`input mt-1.5 ${errors.fullName ? 'input-error' : ''}`}
                aria-invalid={Boolean(errors.fullName)}
                aria-describedby={
                  errors.fullName ? 'profile-full-name-error' : 'profile-full-name-hint'
                }
              />
              {errors.fullName ? (
                <p id="profile-full-name-error" className="mt-1.5 text-sm text-danger">
                  {errors.fullName}
                </p>
              ) : (
                <p id="profile-full-name-hint" className="mt-1.5 text-xs text-muted">
                  Shown on your ideas and comments. Leave blank to show your username instead.
                </p>
              )}
            </div>

            <div>
              <div className="flex items-baseline justify-between gap-3">
                <label htmlFor="profile-bio" className="label mb-0">
                  Bio <span className="font-normal text-muted">(optional)</span>
                </label>
                <span className="text-xs text-muted">{values.bio.length}/1000</span>
              </div>
              <textarea
                id="profile-bio"
                name="bio"
                rows={4}
                value={values.bio}
                onChange={(event) => handleChange('bio', event.target.value)}
                onBlur={() => handleBlur('bio')}
                maxLength={1000}
                placeholder="A short introduction about yourself"
                className={`input mt-1.5 resize-y ${errors.bio ? 'input-error' : ''}`}
                aria-invalid={Boolean(errors.bio)}
                aria-describedby={errors.bio ? 'profile-bio-error' : 'profile-bio-hint'}
              />
              {errors.bio ? (
                <p id="profile-bio-error" className="mt-1.5 text-sm text-danger">
                  {errors.bio}
                </p>
              ) : (
                <p id="profile-bio-hint" className="mt-1.5 text-xs text-muted">
                  Up to 1000 characters.
                </p>
              )}
            </div>

            <div>
              <div className="flex items-baseline justify-between gap-3">
                <label htmlFor="profile-avatar-url" className="label mb-0">
                  Avatar URL <span className="font-normal text-muted">(optional)</span>
                </label>
                <span className="text-xs text-muted">{values.avatarUrl.length}/2048</span>
              </div>
              <div className="mt-1.5 flex flex-col gap-2 sm:flex-row">
                <input
                  id="profile-avatar-url"
                  name="avatarUrl"
                  type="url"
                  inputMode="url"
                  value={values.avatarUrl}
                  onChange={(event) => handleChange('avatarUrl', event.target.value)}
                  onBlur={() => handleBlur('avatarUrl')}
                  maxLength={2048}
                  placeholder="https://example.com/avatar.png"
                  className={`input ${errors.avatarUrl ? 'input-error' : ''}`}
                  aria-invalid={Boolean(errors.avatarUrl)}
                  aria-describedby={
                    errors.avatarUrl ? 'profile-avatar-url-error' : 'profile-avatar-url-hint'
                  }
                />
                {values.avatarUrl && (
                  <button
                    type="button"
                    onClick={() => handleChange('avatarUrl', '')}
                    className="btn-secondary shrink-0"
                  >
                    Clear
                  </button>
                )}
              </div>
              {errors.avatarUrl ? (
                <p id="profile-avatar-url-error" className="mt-1.5 text-sm text-danger">
                  {errors.avatarUrl}
                </p>
              ) : (
                <p id="profile-avatar-url-hint" className="mt-1.5 text-xs text-muted">
                  Only http:// and https:// URLs are accepted. Leave blank to use your initials.
                </p>
              )}
            </div>
          </div>

          <div className="mt-6 flex flex-col-reverse gap-3 border-t border-line pt-5 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={handleReset}
              disabled={!dirty || saving}
              className="btn-secondary"
            >
              Reset
            </button>
            <button type="submit" disabled={saving} className="btn-primary">
              {saving ? (
                <>
                  <Spinner className="h-4 w-4" />
                  Saving...
                </>
              ) : (
                'Save changes'
              )}
            </button>
          </div>
        </form>

        <aside aria-label="Profile preview" className="flex min-w-0 flex-col gap-4">
          <div className="card p-5 text-center">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted">Preview</p>
            <div className="mt-4 flex justify-center">
              <Avatar
                name={values.fullName}
                username={values.username || profile.username}
                avatarUrl={values.avatarUrl}
                size="lg"
              />
            </div>
            <p className="mt-3 truncate text-sm font-semibold text-ink">{previewDisplayName}</p>
            <p className="truncate text-xs text-muted">@{previewUsername}</p>
            {values.bio.trim() && (
              <p className="mt-3 whitespace-pre-wrap break-words text-left text-xs leading-relaxed text-muted">
                {values.bio.trim()}
              </p>
            )}
          </div>

          <div className="card p-5">
            <h2 className="text-sm font-semibold text-ink">Account</h2>
            <dl className="mt-3 space-y-3 text-sm">
              <div>
                <dt className="text-xs font-medium text-muted">Email</dt>
                <dd className="mt-0.5 break-all text-ink">{profile.email}</dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-muted">Role</dt>
                <dd className="mt-1">
                  <span className="inline-flex items-center rounded-full bg-accent/10 px-2.5 py-1 text-xs font-medium capitalize text-accent">
                    {profile.role}
                  </span>
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-muted">Member since</dt>
                <dd className="mt-0.5 text-ink">{formatDate(profile.createdAt)}</dd>
              </div>
            </dl>
          </div>
        </aside>
      </div>
    </div>
  )
}
