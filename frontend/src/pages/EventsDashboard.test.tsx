import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'

import App from '../App'
import { apiRequest } from '../services/api'

vi.mock('../services/api', async (importOriginal) => {
  const original =
    await importOriginal<typeof import('../services/api')>()

  return {
    ...original,
    apiRequest: vi.fn(),
  }
})

const mockApiRequest = vi.mocked(apiRequest)

// Create a representative upcoming event returned by the API.
const mockEvent = {
  _id: 'event-123',
  eventCode: 'EVT-001',
  name: 'Music Festival',
  venue: 'Delhi Stadium',
  category: 'concert',
  date: new Date(Date.now() + 86400000 * 30).toISOString(),
  ticketPrice: 1500,
  seatsAvailable: 100,
}

// Simulate an authenticated user without making a login request.
function createSession() {
  sessionStorage.setItem(
    'evently.session',
    JSON.stringify({
      token: 'test-jwt-token',
      user: {
        id: 'user-123',
        name: 'Test User',
        email: 'test@example.com',
        role: 'user',
      },
    }),
  )
}

function renderDashboard(path = '/') {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  )
}

beforeEach(() => {
  sessionStorage.clear()
  mockApiRequest.mockReset()
  mockApiRequest.mockResolvedValue({ events: [mockEvent] })
})

describe('Events Dashboard', () => {
  it('displays the events dashboard heading', () => {
    renderDashboard()

    expect(
      screen.getByRole('heading', { name: /explore events/i }),
    ).toBeInTheDocument()
  })

  it('prompts unauthenticated users to sign in', () => {
    renderDashboard()

    expect(
      screen.getByRole('link', {
        name: /sign in to explore events/i,
      }),
    ).toHaveAttribute('href', '/login')

    expect(mockApiRequest).not.toHaveBeenCalled()
  })

  it('fetches and displays upcoming events for authenticated users', async () => {
    createSession()
    renderDashboard()

    expect(
      await screen.findByText('Music Festival'),
    ).toBeInTheDocument()

    expect(screen.getByText('Delhi Stadium')).toBeInTheDocument()

    expect(mockApiRequest).toHaveBeenCalledWith(
      '/events',
      expect.objectContaining({
        token: 'test-jwt-token',
      }),
    )
  })

  it('searches events using the name and category filters', async () => {
    createSession()
    renderDashboard('/?name=Music&category=concert')

    await waitFor(() => {
      expect(mockApiRequest).toHaveBeenCalledWith(
        '/events/search?name=Music&category=concert',
        expect.objectContaining({
          token: 'test-jwt-token',
        }),
      )
    })

    expect(
      await screen.findByText('Music Festival'),
    ).toBeInTheDocument()
  })

  it('displays an empty state when no events are available', async () => {
    createSession()
    mockApiRequest.mockResolvedValue({ events: [] })

    renderDashboard()

    expect(
      await screen.findByText(/no events found/i),
    ).toBeInTheDocument()
  })

  it('displays an error when the events request fails', async () => {
    createSession()

    mockApiRequest.mockRejectedValue(
      new Error('Unable to load events'),
    )

    renderDashboard()

    expect(
      await screen.findByRole('alert'),
    ).toHaveTextContent('Unable to load events')
  })
})