import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import Avatar from './Avatar'
import Logo from './Logo'
import { ChevronDownIcon, CloseIcon, LogoutIcon, MenuIcon } from './icons'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { getDisplayName } from '../utils/format'

const desktopLinkClass = ({ isActive }) =>
  `rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
    isActive ? 'bg-accent/10 text-accent' : 'text-muted hover:bg-page hover:text-ink'
  }`

const mobileLinkClass = ({ isActive }) =>
  `block rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
    isActive ? 'bg-accent/10 text-accent' : 'text-ink hover:bg-page'
  }`

export default function Navbar() {
  const { user, logout } = useAuth()
  const { pushToast } = useToast()
  const navigate = useNavigate()
  const location = useLocation()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [userMenuOpen, setUserMenuOpen] = useState(false)
  const userMenuRef = useRef(null)
  const mobileMenuButtonRef = useRef(null)

  useEffect(() => {
    setMobileOpen(false)
    setUserMenuOpen(false)
  }, [location.pathname, location.search])

  useEffect(() => {
    if (!mobileOpen) {
      return undefined
    }

    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        setMobileOpen(false)
        mobileMenuButtonRef.current?.focus()
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [mobileOpen])

  useEffect(() => {
    if (!userMenuOpen) {
      return undefined
    }

    function handlePointerDown(event) {
      if (userMenuRef.current && !userMenuRef.current.contains(event.target)) {
        setUserMenuOpen(false)
      }
    }

    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        setUserMenuOpen(false)
      }
    }

    document.addEventListener('mousedown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('mousedown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [userMenuOpen])

  async function handleLogout() {
    setMobileOpen(false)
    setUserMenuOpen(false)
    await logout()
    navigate('/')
    pushToast('You have been logged out.', 'success')
  }

  const memberLinks = user ? (
    <>
      <NavLink to="/propose" className={desktopLinkClass}>
        Propose Idea
      </NavLink>
      <NavLink to="/my-ideas" className={desktopLinkClass}>
        My Ideas
      </NavLink>
      <NavLink to="/profile" className={desktopLinkClass}>
        Profile
      </NavLink>
      {user.role === 'admin' && (
        <NavLink to="/admin" className={desktopLinkClass}>
          Admin Dashboard
        </NavLink>
      )}
    </>
  ) : null

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-surface/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Link
          to="/"
          className="flex shrink-0 items-center gap-3 rounded-lg"
          onClick={() => setMobileOpen(false)}
        >
          <Logo className="h-10 w-auto shrink-0" />
          <span className="flex flex-col leading-tight">
            <span className="text-lg font-semibold tracking-tight text-ink">IdeaHub</span>
            <span className="hidden text-xs text-muted sm:block">CSCC Tech Department</span>
          </span>
        </Link>

        <nav className="hidden items-center gap-1 lg:flex" aria-label="Main navigation">
          <NavLink to="/" end className={desktopLinkClass}>
            Feed
          </NavLink>
          {memberLinks}
          {user ? (
            <div className="relative ml-2" ref={userMenuRef}>
              <button
                type="button"
                onClick={() => setUserMenuOpen((open) => !open)}
                className="inline-flex items-center gap-2 rounded-lg border border-line bg-surface px-2 py-1.5 text-sm font-medium text-ink transition-colors hover:bg-page"
                aria-haspopup="menu"
                aria-expanded={userMenuOpen}
              >
                <Avatar
                  name={user.fullName}
                  username={user.username}
                  avatarUrl={user.avatarUrl}
                  size="sm"
                />
                <span className="max-w-[7rem] truncate">{user.username}</span>
                <ChevronDownIcon
                  className={`h-4 w-4 text-muted transition-transform ${
                    userMenuOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>
              {userMenuOpen && (
                <div role="menu" className="card absolute right-0 z-50 mt-2 w-60 p-1.5">
                  <div className="px-3 py-2">
                    <p className="truncate text-sm font-medium text-ink">
                      {getDisplayName(user)}
                    </p>
                    <p className="truncate text-xs text-muted">{user.email}</p>
                  </div>
                  <div className="my-1 border-t border-line" />
                  <button
                    type="button"
                    role="menuitem"
                    onClick={handleLogout}
                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-ink transition-colors hover:bg-page"
                  >
                    <LogoutIcon className="h-4 w-4 text-muted" />
                    Logout
                  </button>
                </div>
              )}
            </div>
          ) : (
            <>
              <NavLink to="/login" className={desktopLinkClass}>
                Login
              </NavLink>
              <Link
                to="/signup"
                className="ml-2 inline-flex items-center justify-center rounded-lg bg-accent px-4 py-2 text-sm font-medium text-surface transition-colors hover:bg-accent-hover"
              >
                Sign Up
              </Link>
            </>
          )}
        </nav>

        <button
          ref={mobileMenuButtonRef}
          type="button"
          onClick={() => setMobileOpen((open) => !open)}
          className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-line bg-surface text-ink transition-colors hover:bg-page lg:hidden"
          aria-expanded={mobileOpen}
          aria-controls="mobile-menu"
          aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
        >
          {mobileOpen ? <CloseIcon className="h-5 w-5" /> : <MenuIcon className="h-5 w-5" />}
        </button>
      </div>

      {mobileOpen && (
        <div id="mobile-menu" className="border-t border-line bg-surface lg:hidden">
          <nav
            className="mx-auto flex max-w-6xl flex-col gap-1 px-4 py-4 sm:px-6"
            aria-label="Mobile navigation"
          >
            <NavLink
              to="/"
              end
              className={mobileLinkClass}
              onClick={() => setMobileOpen(false)}
            >
              Feed
            </NavLink>
            {user ? (
              <>
                <NavLink
                  to="/propose"
                  className={mobileLinkClass}
                  onClick={() => setMobileOpen(false)}
                >
                  Propose Idea
                </NavLink>
                <NavLink
                  to="/my-ideas"
                  className={mobileLinkClass}
                  onClick={() => setMobileOpen(false)}
                >
                  My Ideas
                </NavLink>
                <NavLink
                  to="/profile"
                  className={mobileLinkClass}
                  onClick={() => setMobileOpen(false)}
                >
                  Profile
                </NavLink>
                {user.role === 'admin' && (
                  <NavLink
                    to="/admin"
                    className={mobileLinkClass}
                    onClick={() => setMobileOpen(false)}
                  >
                    Admin Dashboard
                  </NavLink>
                )}
                <div className="mt-3 flex items-center gap-3 border-t border-line pt-4">
                  <Avatar
                    name={user.fullName}
                    username={user.username}
                    avatarUrl={user.avatarUrl}
                    size="md"
                  />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-ink">
                      {getDisplayName(user)}
                    </p>
                    <p className="truncate text-xs text-muted">{user.email}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="btn-secondary mt-2 w-full"
                >
                  <LogoutIcon className="h-4 w-4" />
                  Logout
                </button>
              </>
            ) : (
              <div className="mt-2 flex flex-col gap-2 border-t border-line pt-4">
                <NavLink
                  to="/login"
                  className={mobileLinkClass}
                  onClick={() => setMobileOpen(false)}
                >
                  Login
                </NavLink>
                <Link
                  to="/signup"
                  onClick={() => setMobileOpen(false)}
                  className="btn-primary w-full"
                >
                  Sign Up
                </Link>
              </div>
            )}
          </nav>
        </div>
      )}
    </header>
  )
}
