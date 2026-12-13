interface ApiRequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH'
  token?: string
  body?: unknown
  signal?: AbortSignal
}

// Preserve HTTP status codes and meaningful backend error messages.
export class ApiError extends Error {
  readonly status: number

  constructor(message: string, status: number) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

// Resolve the backend URL from environment configuration.
function getApiBaseUrl(): string {
  return (
    import.meta.env.VITE_API_URL || 'http://localhost:5000/api'
  ).replace(/\/+$/, '')
}

// Centralize API communication to avoid duplicated network logic.
export async function apiRequest<T = unknown>(
  endpoint: string,
  options: ApiRequestOptions = {},
): Promise<T> {
  const headers = new Headers({
    Accept: 'application/json',
  })

  // Include authentication credentials for protected endpoints.
  if (options.token) {
    headers.set('Authorization', `Bearer ${options.token}`)
  }

  if (options.body !== undefined) {
    headers.set('Content-Type', 'application/json')
  }

  const path = endpoint.startsWith('/') ? endpoint : `/${endpoint}`

  const response = await fetch(`${getApiBaseUrl()}${path}`, {
    method: options.method ?? 'GET',
    headers,
    body:
      options.body !== undefined
        ? JSON.stringify(options.body)
        : undefined,
    signal: options.signal,
  })

  // Handle empty or non-JSON responses without exposing parsing errors.
  const data: unknown = await response.json().catch(() => null)

  if (!response.ok) {
    const message =
      typeof data === 'object' &&
      data !== null &&
      'message' in data &&
      typeof data.message === 'string'
        ? data.message
        : 'Something went wrong. Please try again.'

    throw new ApiError(message, response.status)
  }

  return data as T
}