const rawBaseUrl = import.meta.env.VITE_API_URL ?? ''
export const API_BASE_URL = rawBaseUrl.replace(/\/+$/, '')

let unauthorizedHandler = null

export function setUnauthorizedHandler(handler) {
  unauthorizedHandler = handler
}

export class ApiError extends Error {
  constructor({ status = 0, code = 'REQUEST_FAILED', message = 'Request failed', details } = {}) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
    this.details = details
  }
}

const FALLBACK_MESSAGES = {
  401: 'Please log in to continue.',
  403: 'You are not allowed to do that.',
  404: 'The requested resource was not found.',
  409: 'That action conflicts with existing data.',
  429: 'Too many attempts. Please try again later.',
}

function fallbackMessage(status) {
  if (status >= 500) {
    return 'Something went wrong on our side. Please try again.'
  }
  return FALLBACK_MESSAGES[status] ?? 'Something went wrong. Please try again.'
}

export async function apiRequest(
  path,
  { method = 'GET', body, signal, skipAuthHandler = false } = {},
) {
  const headers = { Accept: 'application/json' }
  const init = { method, credentials: 'include', headers, signal }

  if (body !== undefined) {
    headers['Content-Type'] = 'application/json'
    init.body = JSON.stringify(body)
  }

  let response
  try {
    response = await fetch(`${API_BASE_URL}${path}`, init)
  } catch (error) {
    if (error?.name === 'AbortError') {
      throw error
    }
    throw new ApiError({
      status: 0,
      code: 'NETWORK_ERROR',
      message: 'Unable to reach the server. Check your connection and try again.',
    })
  }

  let payload = null
  const text = await response.text()
  if (text) {
    try {
      payload = JSON.parse(text)
    } catch {
      payload = null
    }
  }

  if (!response.ok) {
    const apiError = payload?.error ?? {}
    const message =
      response.status >= 500
        ? fallbackMessage(response.status)
        : response.status === 401 && apiError.code === 'UNAUTHENTICATED'
          ? 'Please log in to continue.'
          : apiError.message || fallbackMessage(response.status)

    const error = new ApiError({
      status: response.status,
      code: apiError.code || 'REQUEST_FAILED',
      message,
      details: apiError.details,
    })

    if (response.status === 401 && !skipAuthHandler) {
      unauthorizedHandler?.()
    }

    throw error
  }

  return payload
}

export function getFieldErrors(error) {
  if (!error || !Array.isArray(error.details)) {
    return {}
  }

  const fieldErrors = {}
  for (const detail of error.details) {
    if (detail?.field && detail?.message && !fieldErrors[detail.field]) {
      fieldErrors[detail.field] = detail.message
    }
  }
  return fieldErrors
}
