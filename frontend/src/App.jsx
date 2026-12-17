import { useEffect } from 'react'
import { Route, Routes, useLocation } from 'react-router-dom'
import ErrorBoundary from './components/ErrorBoundary'
import Layout from './components/Layout'
import { GuestOnly, RequireAdmin, RequireAuth } from './components/ProtectedRoute'
import AdminDashboardPage from './pages/AdminDashboardPage'
import FeedPage from './pages/FeedPage'
import ForbiddenPage from './pages/ForbiddenPage'
import IdeaDetailsPage from './pages/IdeaDetailsPage'
import IdeaFormPage from './pages/IdeaFormPage'
import LoginPage from './pages/LoginPage'
import MyIdeasPage from './pages/MyIdeasPage'
import NotFoundPage from './pages/NotFoundPage'
import ProfilePage from './pages/ProfilePage'
import SignupPage from './pages/SignupPage'

const ROUTE_TITLES = [
  { pattern: /^\/$/, title: 'IdeaHub — CSCC Tech Department' },
  { pattern: /^\/login$/, title: 'Login — IdeaHub' },
  { pattern: /^\/signup$/, title: 'Sign Up — IdeaHub' },
  { pattern: /^\/propose$/, title: 'Propose an Idea — IdeaHub' },
  { pattern: /^\/my-ideas$/, title: 'My Ideas — IdeaHub' },
  { pattern: /^\/profile$/, title: 'Profile — IdeaHub' },
  { pattern: /^\/admin$/, title: 'Admin Dashboard — IdeaHub' },
  { pattern: /^\/403$/, title: 'Access Denied — IdeaHub' },
  { pattern: /^\/ideas\/[^/]+\/edit$/, title: 'Edit Idea — IdeaHub' },
  { pattern: /^\/ideas\/[^/]+$/, title: 'Idea Details — IdeaHub' },
]

function RouteEffects() {
  const { pathname } = useLocation()

  useEffect(() => {
    window.scrollTo(0, 0)
    const match = ROUTE_TITLES.find((entry) => entry.pattern.test(pathname))
    document.title = match ? match.title : 'Page Not Found — IdeaHub'
  }, [pathname])

  return null
}

export default function App() {
  return (
    <ErrorBoundary>
      <RouteEffects />
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<FeedPage />} />
          <Route path="ideas/:id" element={<IdeaDetailsPage />} />

          <Route element={<GuestOnly />}>
            <Route path="login" element={<LoginPage />} />
            <Route path="signup" element={<SignupPage />} />
          </Route>

          <Route element={<RequireAuth />}>
            <Route path="propose" element={<IdeaFormPage mode="create" />} />
            <Route path="ideas/:id/edit" element={<IdeaFormPage mode="edit" />} />
            <Route path="my-ideas" element={<MyIdeasPage />} />
            <Route path="profile" element={<ProfilePage />} />
          </Route>

          <Route element={<RequireAdmin />}>
            <Route path="admin" element={<AdminDashboardPage />} />
          </Route>

          <Route path="403" element={<ForbiddenPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </ErrorBoundary>
  )
}
