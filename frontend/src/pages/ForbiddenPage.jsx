import { Link } from 'react-router-dom'
import { ShieldIcon } from '../components/icons'

export default function ForbiddenPage() {
  return (
    <section className="mx-auto flex max-w-xl flex-col items-center px-4 py-20 text-center sm:px-6">
      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-danger/10 text-danger">
        <ShieldIcon className="h-6 w-6" />
      </div>
      <p className="mt-4 text-sm font-semibold uppercase tracking-[0.2em] text-accent">403</p>
      <h1 className="mt-3 text-3xl font-semibold tracking-tight text-ink">Access denied</h1>
      <p className="mt-3 text-base leading-relaxed text-muted">
        You are not allowed to view this page. Admin access is required.
      </p>
      <Link to="/" className="btn-primary mt-8">
        Back to feed
      </Link>
    </section>
  )
}
