import { Link } from 'react-router-dom'
import Logo from './Logo'
import { useAuth } from '../context/AuthContext'

const footerLinkClass = 'transition-colors hover:text-accent'

export default function Footer() {
  const { user } = useAuth()
  const year = new Date().getFullYear()

  return (
    <footer className="mt-16 border-t border-line bg-surface">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:px-6 md:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] lg:px-8">
        <div className="max-w-md">
          <Link to="/" className="inline-flex items-center gap-3 rounded-lg" aria-label="IdeaHub home">
            <Logo className="h-12 w-auto shrink-0" />
            <span className="flex flex-col leading-tight">
              <span className="text-lg font-semibold tracking-tight text-ink">IdeaHub</span>
              <span className="text-xs text-muted">CSCC Tech Department</span>
            </span>
          </Link>
          <p className="mt-4 text-sm leading-relaxed text-muted">
            A community idea management platform for the CSCC Tech Department. Propose projects,
            events and improvements, then discuss and vote on what comes next.
          </p>
        </div>

        <div className="md:justify-self-end">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-ink">Explore</h2>
          <ul className="mt-3 space-y-2 text-sm text-muted">
            <li>
              <Link to="/" className={footerLinkClass}>
                Feed
              </Link>
            </li>
            {user ? (
              <>
                <li>
                  <Link to="/propose" className={footerLinkClass}>
                    Propose Idea
                  </Link>
                </li>
                <li>
                  <Link to="/my-ideas" className={footerLinkClass}>
                    My Ideas
                  </Link>
                </li>
                <li>
                  <Link to="/profile" className={footerLinkClass}>
                    Profile
                  </Link>
                </li>
                {user.role === 'admin' && (
                  <li>
                    <Link to="/admin" className={footerLinkClass}>
                      Admin Dashboard
                    </Link>
                  </li>
                )}
              </>
            ) : (
              <>
                <li>
                  <Link to="/login" className={footerLinkClass}>
                    Login
                  </Link>
                </li>
                <li>
                  <Link to="/signup" className={footerLinkClass}>
                    Sign Up
                  </Link>
                </li>
              </>
            )}
          </ul>
        </div>
      </div>

      <div className="border-t border-line">
        <div className="mx-auto max-w-6xl px-4 py-5 text-xs text-muted sm:px-6 lg:px-8">
          &copy; {year} CSCC Tech Department. All rights reserved.
        </div>
      </div>
    </footer>
  )
}
