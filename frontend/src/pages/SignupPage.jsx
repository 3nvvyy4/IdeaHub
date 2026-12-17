import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import AuthShell from '../components/AuthShell'
import Spinner from '../components/Spinner'
import { signup } from '../api/auth'
import { getFieldErrors } from '../api/client'
import { useToast } from '../context/ToastContext'
import { validateSignup } from '../utils/validation'

export default function SignupPage() {
  const { pushToast } = useToast()
  const navigate = useNavigate()
  const location = useLocation()
  const redirectFrom =
    typeof location.state?.from === 'string' && location.state.from.startsWith('/')
      ? location.state.from
      : undefined

  const [values, setValues] = useState({
    username: '',
    email: '',
    password: '',
  })
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [showPassword, setShowPassword] = useState(false)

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
    const nextErrors = validateSignup(values)
    setErrors((current) => ({ ...current, [field]: nextErrors[field] }))
  }

  async function handleSubmit(event) {
    event.preventDefault()
    const nextErrors = validateSignup(values)
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) {
      return
    }

    setSubmitting(true)
    setFormError('')

    try {
      await signup({
        username: values.username.trim(),
        email: values.email.trim(),
        password: values.password,
      })
      pushToast('Account created. Please log in.', 'success')
      navigate('/login', {
        replace: true,
        state: { identifier: values.email.trim(), from: redirectFrom },
      })
    } catch (error) {
      let toastMessage = error?.message || 'Unable to create your account. Please try again.'
      const mappedErrors = {}

      if (error?.status === 422) {
        const fieldErrors = getFieldErrors(error)
        if (fieldErrors.username) mappedErrors.username = fieldErrors.username
        if (fieldErrors.email) mappedErrors.email = fieldErrors.email
        if (fieldErrors.password) mappedErrors.password = fieldErrors.password
        if (fieldErrors.body) {
          setFormError(fieldErrors.body)
          toastMessage = fieldErrors.body
        } else if (Object.keys(mappedErrors).length > 0) {
          toastMessage = 'Please check the highlighted fields.'
        } else {
          setFormError(error.message)
        }
      } else if (error?.status === 409) {
        if (error.code === 'EMAIL_IN_USE') {
          mappedErrors.email = error.message
        } else if (error.code === 'USERNAME_TAKEN') {
          mappedErrors.username = error.message
        } else {
          setFormError(error.message)
        }
      } else {
        setFormError(error?.message || 'Unable to create your account. Please try again.')
      }

      if (Object.keys(mappedErrors).length > 0) {
        setErrors((current) => ({ ...current, ...mappedErrors }))
      }
      pushToast(toastMessage, 'error')
    } finally {
      setSubmitting(false)
    }
  }

  const usernameDescribedBy = errors.username
    ? 'signup-username-error'
    : 'signup-username-hint'
  const emailDescribedBy = errors.email ? 'signup-email-error' : undefined
  const passwordDescribedBy = errors.password
    ? 'signup-password-error signup-password-hint'
    : 'signup-password-hint'

  return (
    <AuthShell
      title="Create your account"
      subtitle="Join the CSCC Tech Department community and share your ideas."
      footer={
        <>
          <p>
            Already have an account?{' '}
            <Link
              to="/login"
              state={redirectFrom ? { from: redirectFrom } : undefined}
              className="font-medium text-accent transition-colors hover:text-accent-hover"
            >
              Login
            </Link>
          </p>
          <p className="mt-2">
            <Link to="/" className="text-xs text-muted transition-colors hover:text-accent">
              &larr; Back to feed
            </Link>
          </p>
        </>
      }
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        {formError && (
          <div
            role="alert"
            className="rounded-lg border border-danger/30 bg-danger/10 px-3.5 py-3 text-sm text-ink"
          >
            {formError}
          </div>
        )}

        <div>
          <label htmlFor="signup-username" className="label">
            Username
          </label>
          <input
            id="signup-username"
            name="username"
            type="text"
            autoComplete="username"
            value={values.username}
            onChange={(event) => handleChange('username', event.target.value)}
            onBlur={() => handleBlur('username')}
            className={`input ${errors.username ? 'input-error' : ''}`}
            placeholder="e.g. sara_dev"
            maxLength={30}
            aria-invalid={Boolean(errors.username)}
            aria-describedby={usernameDescribedBy}
          />
          {errors.username ? (
            <p id="signup-username-error" className="mt-1.5 text-sm text-danger">
              {errors.username}
            </p>
          ) : (
            <p id="signup-username-hint" className="mt-1.5 text-xs text-muted">
              3&ndash;30 characters: letters, numbers, dots, underscores, or hyphens.
            </p>
          )}
        </div>

        <div>
          <label htmlFor="signup-email" className="label">
            Email
          </label>
          <input
            id="signup-email"
            name="email"
            type="email"
            autoComplete="email"
            value={values.email}
            onChange={(event) => handleChange('email', event.target.value)}
            onBlur={() => handleBlur('email')}
            className={`input ${errors.email ? 'input-error' : ''}`}
            placeholder="you@example.com"
            maxLength={254}
            aria-invalid={Boolean(errors.email)}
            aria-describedby={emailDescribedBy}
          />
          {errors.email && (
            <p id="signup-email-error" className="mt-1.5 text-sm text-danger">
              {errors.email}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="signup-password" className="label">
            Password
          </label>
          <div className="relative">
            <input
              id="signup-password"
              name="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              value={values.password}
              onChange={(event) => handleChange('password', event.target.value)}
              onBlur={() => handleBlur('password')}
              className={`input pr-16 ${errors.password ? 'input-error' : ''}`}
              maxLength={128}
              aria-invalid={Boolean(errors.password)}
              aria-describedby={passwordDescribedBy}
            />
            <button
              type="button"
              onClick={() => setShowPassword((visible) => !visible)}
              className="absolute inset-y-0 right-0 flex items-center rounded-r-lg px-3.5 text-xs font-semibold uppercase tracking-wide text-muted transition-colors hover:text-ink"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              aria-pressed={showPassword}
            >
              {showPassword ? 'Hide' : 'Show'}
            </button>
          </div>
          {errors.password ? (
            <p id="signup-password-error" className="mt-1.5 text-sm text-danger">
              {errors.password}
            </p>
          ) : (
            <p id="signup-password-hint" className="mt-1.5 text-xs text-muted">
              Use 8&ndash;128 characters.
            </p>
          )}
        </div>

        <button type="submit" disabled={submitting} className="btn-primary w-full">
          {submitting ? (
            <>
              <Spinner className="h-4 w-4" />
              Creating account...
            </>
          ) : (
            'Sign Up'
          )}
        </button>
      </form>
    </AuthShell>
  )
}
