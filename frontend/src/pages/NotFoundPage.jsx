import { Link } from 'react-router-dom'

export default function NotFoundPage({
  title = 'Page not found',
  message = "The page you're looking for doesn't exist or may have moved.",
}) {
  return (
    <section className="mx-auto flex max-w-xl flex-col items-center px-4 py-20 text-center sm:px-6">
      <p className="text-sm font-semibold uppercase tracking-[0.2em] text-accent">404</p>
      <h1 className="mt-3 text-3xl font-semibold tracking-tight text-ink">{title}</h1>
      <p className="mt-3 text-base leading-relaxed text-muted">{message}</p>
      <Link to="/" className="btn-primary mt-8">
        Back to feed
      </Link>
    </section>
  )
}
