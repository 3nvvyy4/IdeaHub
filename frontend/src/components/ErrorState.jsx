import { AlertTriangleIcon } from './icons'

export default function ErrorState({
  title = 'Something went wrong',
  message,
  onRetry,
  retryLabel = 'Try again',
  className = '',
}) {
  return (
    <div
      role="alert"
      className={`card flex flex-col items-center px-6 py-10 text-center ${className}`}
    >
      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-danger/10 text-danger">
        <AlertTriangleIcon className="h-6 w-6" />
      </div>
      <h2 className="mt-4 text-base font-semibold text-ink">{title}</h2>
      {message && <p className="mt-1.5 max-w-md text-sm leading-relaxed text-muted">{message}</p>}
      {onRetry && (
        <button type="button" onClick={onRetry} className="btn-secondary mt-5">
          {retryLabel}
        </button>
      )}
    </div>
  )
}
