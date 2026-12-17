import { useEffect } from 'react'
import { Route, Routes, useLocation } from 'react-router-dom'
import ErrorBoundary from './components/ErrorBoundary'
import Layout from './components/Layout'
import { GuestOnly, RequireAdmin, RequireAuth } from './components/ProtectedRoute'
import FeedPage from './pages/FeedPage'
import ForbiddenPage from './pages/ForbiddenPage'
import IdeaDetailsPage from './pages/IdeaDetailsPage'
import LoginPage from './pages/LoginPage'
import NotFoundPage from './pages/NotFoundPage'
import PlaceholderPage from './pages/PlaceholderPage'
import SignupPage from './pages/SignupPage'

function ScrollToTop() {
  const { pathname } = useLocation()

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])

  return null
}

export default function App() {
  return (
    <ErrorBoundary>
      <ScrollToTop />
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<FeedPage />} />
          <Route path="ideas/:id" element={<IdeaDetailsPage />} />

          <Route element={<GuestOnly />}>
            <Route path="login" element={<LoginPage />} />
            <Route path="signup" element={<SignupPage />} />
          </Route>

          <Route element={<RequireAuth />}>
            <Route
              path="propose"
              element={
                <PlaceholderPage
                  title="Propose Idea"
                  description="The idea submission form will be available soon."
                />
              }
            />
            <Route
              path="my-ideas"
              element={
                <PlaceholderPage
                  title="My Ideas"
                  description="Tracking your submissions and their review status will be available soon."
                />
              }
            />
            <Route
              path="profile"
              element={
                <PlaceholderPage
                  title="Profile"
                  description="Profile editing will be available soon."
                />
              }
            />
          </Route>

          <Route element={<RequireAdmin />}>
            <Route
              path="admin"
              element={
                <PlaceholderPage
                  title="Admin Dashboard"
                  description="Reviewing submissions, pinning ideas and moderating comments will be available soon."
                />
              }
            />
          </Route>

          <Route path="403" element={<ForbiddenPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </ErrorBoundary>
  )
}
