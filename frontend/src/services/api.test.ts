import { afterEach, describe, expect, it, vi } from 'vitest'
import { apiRequest } from './api'

afterEach(() => {
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
})

describe('API client', () => {
  it('sends requests to the configured backend URL', async () => {
    vi.stubEnv('VITE_API_URL', 'http://localhost:5000/api')

    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ events: [] }), {
        status: 200,
      }),
    )

    vi.stubGlobal('fetch', fetchMock)

    const result = await apiRequest('/events')

    expect(fetchMock).toHaveBeenCalledWith(
      'http://localhost:5000/api/events',
      expect.any(Object),
    )

    expect(result).toEqual({ events: [] })
  })

  it('includes the authentication token in protected requests', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ bookings: [] }), {
        status: 200,
      }),
    )

    vi.stubGlobal('fetch', fetchMock)

    await apiRequest('/bookings/me', {
      token: 'test-token',
    })

    // Protected requests must include the Bearer token.
    const headers = new Headers(fetchMock.mock.calls[0][1].headers)

    expect(headers.get('Authorization')).toBe('Bearer test-token')
  })

  it('sends JSON request bodies correctly', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ message: 'Success' }), {
        status: 201,
      }),
    )

    vi.stubGlobal('fetch', fetchMock)

    await apiRequest('/events/test-id/book', {
      method: 'POST',
      token: 'test-token',
      body: { tickets: 2 },
    })

    const options = fetchMock.mock.calls[0][1]
    const headers = new Headers(options.headers)

    expect(options.method).toBe('POST')
    expect(options.body).toBe(JSON.stringify({ tickets: 2 }))
    expect(headers.get('Content-Type')).toBe('application/json')
  })

  it('preserves backend error messages and HTTP status codes', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({ message: 'Insufficient available seats' }),
          { status: 409 },
        ),
      ),
    )

    // Display meaningful backend errors instead of generic failures.
    await expect(apiRequest('/events/test-id/book')).rejects.toMatchObject({
      message: 'Insufficient available seats',
      status: 409,
    })
  })
})