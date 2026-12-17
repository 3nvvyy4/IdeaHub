import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import Spinner from './Spinner'

function AuthLoading() {
  return (
    <div className="flex min-h-[50vh] items-center justify-center px-4">
      <Spinner label="Checking your session..." />
    </div>
  )
}

function getSafeRedirectTarget(location) {
  const from = location.state?.from
  return typeof from === 'string' && from.startsWith('/') ? from : '/'
}

export function RequireAuth() {
  const { user, initializing } = useAuth()
  const location = useLocation()

  if (initializing) {
    return <AuthLoading />
  }

  if (!user) {
    return (
      <Navigate
        to="/login"
        replace
        state={{ from: `${location.pathname}${location.search}` }}
      />
    )
  }

  return <Outlet />
}

export function RequireAdmin() {
  const { user, initializing } = useAuth()
  const location = useLocation()

  if (initializing) {
    return <AuthLoading />
  }

  if (!user) {
    return (
      <Navigate
        to="/login"
        replace
        state={{ from: `${location.pathname}${location.search}` }}
      />
    )
  }

  if (user.role !== 'admin') {
    return <Navigate to="/403" replace />
  }

  return <Outlet />
}

export function GuestOnly() {
  const { user, initializing } = useAuth()
  const location = useLocation()

  if (initializing) {
    return <AuthLoading />
  }

  if (user) {
    return <Navigate to={getSafeRedirectTarget(location)} replace />
  }

  return <Outlet />
}
