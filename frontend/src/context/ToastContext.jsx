import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { CheckCircleIcon, CloseIcon, ErrorCircleIcon, InfoIcon } from '../components/icons'

const ToastContext = createContext(null)

const TOAST_STYLES = {
  success: {
    icon: CheckCircleIcon,
    iconClass: 'text-success',
    borderClass: 'border-success/30',
  },
  error: {
    icon: ErrorCircleIcon,
    iconClass: 'text-danger',
    borderClass: 'border-danger/30',
  },
  info: {
    icon: InfoIcon,
    iconClass: 'text-accent',
    borderClass: 'border-accent/30',
  },
}

let nextToastId = 0

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])
  const timersRef = useRef(new Map())

  const dismissToast = useCallback((id) => {
    const timer = timersRef.current.get(id)
    if (timer) {
      clearTimeout(timer)
      timersRef.current.delete(id)
    }
    setToasts((current) => current.filter((toast) => toast.id !== id))
  }, [])

  const pushToast = useCallback(
    (message, type = 'success') => {
      const id = (nextToastId += 1)
      setToasts((current) => [...current, { id, message, type }])
      const timer = setTimeout(() => dismissToast(id), 4500)
      timersRef.current.set(id, timer)
      return id
    },
    [dismissToast],
  )

  useEffect(() => {
    const timers = timersRef.current
    return () => {
      timers.forEach((timer) => clearTimeout(timer))
      timers.clear()
    }
  }, [])

  const value = useMemo(() => ({ pushToast, dismissToast }), [pushToast, dismissToast])

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        className="pointer-events-none fixed inset-x-4 bottom-4 z-50 flex flex-col items-end gap-2 sm:left-auto sm:right-6 sm:bottom-6 sm:w-full sm:max-w-sm"
        aria-live="polite"
      >
        {toasts.map((toast) => {
          const style = TOAST_STYLES[toast.type] ?? TOAST_STYLES.info
          const Icon = style.icon
          return (
            <div
              key={toast.id}
              role={toast.type === 'error' ? 'alert' : 'status'}
              className={`pointer-events-auto flex w-full items-start gap-3 rounded-xl border bg-surface p-4 text-sm text-ink shadow-card ${style.borderClass}`}
            >
              <Icon className={`mt-0.5 h-5 w-5 shrink-0 ${style.iconClass}`} />
              <p className="flex-1 leading-relaxed">{toast.message}</p>
              <button
                type="button"
                onClick={() => dismissToast(toast.id)}
                className="-mr-1 -mt-1 rounded-lg p-1 text-muted transition-colors hover:bg-page hover:text-ink"
                aria-label="Dismiss notification"
              >
                <CloseIcon className="h-4 w-4" />
              </button>
            </div>
          )
        })}
      </div>
    </ToastContext.Provider>
  )
}

export function useToast() {
  const context = useContext(ToastContext)
  if (!context) {
    throw new Error('useToast must be used within a ToastProvider')
  }
  return context
}
