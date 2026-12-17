import { Link } from 'react-router-dom'
import { AlertTriangleIcon } from '../components/icons'

export default function GenericErrorPage({ onReset }) {
  return (
    <section className="mx-auto flex min-h-[60vh] max-w-xl flex-col items-center justify-center px-4 py-20 text-center sm:px-6">
      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-danger/10 text-danger">
        <AlertTriangleIcon className="h-6 w-6" />
      </div>
      <h1 className="mt-4 text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
        Something went wrong
      </h1>
      <p className="mt-3 text-base leading-relaxed text-muted">
        An unexpected error occurred. Try reloading the page, or head back to the feed.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <button type="button" onClick={() => window.location.reload()} className="btn-primary">
          Reload page
        </button>
        <Link to="/" onClick={() => onReset?.()} className="btn-secondary">
          Back to feed
        </Link>
      </div>
    </section>
  )
}
