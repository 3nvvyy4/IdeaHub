import Logo from './Logo'

export default function AuthShell({ title, subtitle, children, footer }) {
  return (
    <div className="flex min-h-[calc(100vh-12rem)] items-center justify-center px-4 py-12 sm:px-6 sm:py-16">
      <div className="card w-full max-w-md p-6 sm:p-8">
        <div className="flex flex-col items-center text-center">
          <Logo className="h-24 w-auto" />
          <h1 className="mt-3 text-2xl font-semibold tracking-tight text-ink">{title}</h1>
          {subtitle && <p className="mt-1.5 text-sm text-muted">{subtitle}</p>}
        </div>
        <div className="mt-6">{children}</div>
        {footer && (
          <div className="mt-6 border-t border-line pt-5 text-center text-sm text-muted">
            {footer}
          </div>
        )}
      </div>
    </div>
  )
}
