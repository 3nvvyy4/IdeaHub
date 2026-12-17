import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import AuthShell from '../components/AuthShell'
import Spinner from '../components/Spinner'
import { getFieldErrors } from '../api/client'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { getDisplayName } from '../utils/format'
import { validateLogin } from '../utils/validation'

export default function LoginPage() {
  const { login } = useAuth()
  const { pushToast } = useToast()
  const navigate = useNavigate()
  const location = useLocation()
  const redirectTarget =
    typeof location.state?.from === 'string' && location.state.from.startsWith('/')
      ? location.state.from
      : '/'

  const [values, setValues] = useState({
    identifier: location.state?.identifier ?? '',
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
    const nextErrors = validateLogin(values)
    setErrors((current) => ({ ...current, [field]: nextErrors[field] }))
  }

  async function handleSubmit(event) {
    event.preventDefault()
    const nextErrors = validateLogin(values)
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) {
      return
    }

    setSubmitting(true)
    setFormError('')

    try {
      const loggedInUser = await login(values.identifier.trim(), values.password)
      pushToast(`Welcome back, ${getDisplayName(loggedInUser)}!`, 'success')
      navigate(redirectTarget, { replace: true })
    } catch (error) {
      let toastMessage = error?.message || 'Unable to log in. Please try again.'

      if (error?.status === 422) {
        const fieldErrors = getFieldErrors(error)
        const mappedErrors = {}
        if (fieldErrors.identifier) mappedErrors.identifier = fieldErrors.identifier
        if (fieldErrors.password) mappedErrors.password = fieldErrors.password
        setErrors((current) => ({ ...current, ...mappedErrors }))
        if (fieldErrors.body) {
          setFormError(fieldErrors.body)
          toastMessage = fieldErrors.body
        } else if (Object.keys(mappedErrors).length > 0) {
          toastMessage = 'Please check the highlighted fields.'
        } else {
          setFormError(error.message)
        }
      } else {
        setFormError(error?.message || 'Unable to log in. Please try again.')
      }

      pushToast(toastMessage, 'error')
    } finally {
      setSubmitting(false)
    }
  }

  const signupState = location.state?.from ? { from: location.state.from } : undefined

  return (
    <AuthShell
      title="Welcome back"
      subtitle="Log in to propose ideas, vote and join the discussion."
      footer={
        <>
          <p>
            Don&apos;t have an account?{' '}
            <Link
              to="/signup"
              state={signupState}
              className="font-medium text-accent transition-colors hover:text-accent-hover"
            >
              Sign Up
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
          <label htmlFor="login-identifier" className="label">
            Email or username
          </label>
          <input
            id="login-identifier"
            name="identifier"
            type="text"
            autoComplete="username"
            value={values.identifier}
            onChange={(event) => handleChange('identifier', event.target.value)}
            onBlur={() => handleBlur('identifier')}
            className={`input ${errors.identifier ? 'input-error' : ''}`}
            placeholder="you@example.com or username"
            maxLength={254}
            aria-invalid={Boolean(errors.identifier)}
            aria-describedby={errors.identifier ? 'login-identifier-error' : undefined}
          />
          {errors.identifier && (
            <p id="login-identifier-error" className="mt-1.5 text-sm text-danger">
              {errors.identifier}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="login-password" className="label">
            Password
          </label>
          <div className="relative">
            <input
              id="login-password"
              name="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              value={values.password}
              onChange={(event) => handleChange('password', event.target.value)}
              onBlur={() => handleBlur('password')}
              className={`input pr-16 ${errors.password ? 'input-error' : ''}`}
              maxLength={128}
              aria-invalid={Boolean(errors.password)}
              aria-describedby={errors.password ? 'login-password-error' : undefined}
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
          {errors.password && (
            <p id="login-password-error" className="mt-1.5 text-sm text-danger">
              {errors.password}
            </p>
          )}
        </div>

        <button type="submit" disabled={submitting} className="btn-primary w-full">
          {submitting ? (
            <>
              <Spinner className="h-4 w-4" />
              Logging in...
            </>
          ) : (
            'Login'
          )}
        </button>
      </form>
    </AuthShell>
  )
}
