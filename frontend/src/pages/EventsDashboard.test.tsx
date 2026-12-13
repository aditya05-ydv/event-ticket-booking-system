
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import userEvent from '@testing-library/user-event'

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
      screen.getByRole('heading', {
  name: /explore events/i,
  level: 1,
}),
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
      await screen.findByRole('button', {
  name: 'View details for Music Festival',
}),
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
      await screen.findByRole('button', {
  name: 'View details for Music Festival',
}),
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
describe('Advanced event filters', () => {
 it('displays all required advanced filter controls', async () => {
  createSession()
  renderDashboard()

  expect(screen.getByLabelText(/^venue$/i)).toBeInTheDocument()
  expect(screen.getByLabelText(/^minimum price$/i)).toBeInTheDocument()
  expect(screen.getByLabelText(/^maximum price$/i)).toBeInTheDocument()
  expect(screen.getByLabelText(/^start date$/i)).toBeInTheDocument()
  expect(screen.getByLabelText(/^end date$/i)).toBeInTheDocument()

  expect(
    screen.getByRole('button', { name: /apply filters/i }),
  ).toBeInTheDocument()

  // Wait for the event data to finish loading.
  expect(
    await screen.findByRole('button', {
      name: 'View details for Music Festival',
    }),
  ).toBeInTheDocument()
})

  it('searches events by venue and ticket price range', async () => {
    createSession()
    renderDashboard()

    await userEvent.type(
      screen.getByLabelText(/^venue$/i),
      'Delhi',
    )

    await userEvent.type(
      screen.getByLabelText(/^minimum price$/i),
      '500',
    )

    await userEvent.type(
      screen.getByLabelText(/^maximum price$/i),
      '2000',
    )

    await userEvent.click(
      screen.getByRole('button', { name: /apply filters/i }),
    )

    await waitFor(() => {
      expect(mockApiRequest).toHaveBeenCalledWith(
        '/events/search?venue=Delhi&minPrice=500&maxPrice=2000',
        expect.objectContaining({
          token: 'test-jwt-token',
        }),
      )
    })
  })

  it('preserves existing name and category filters', async () => {
    createSession()
    renderDashboard('/?name=Music&category=concert')

    await userEvent.type(
      screen.getByLabelText(/^venue$/i),
      'Delhi',
    )

    await userEvent.click(
      screen.getByRole('button', { name: /apply filters/i }),
    )

    await waitFor(() => {
      expect(mockApiRequest).toHaveBeenCalledWith(
        '/events/search?name=Music&venue=Delhi&category=concert',
        expect.objectContaining({
          token: 'test-jwt-token',
        }),
      )
    })
  })

  it('rejects an invalid ticket price range', async () => {
    createSession()
    renderDashboard()

    await userEvent.type(
      screen.getByLabelText(/^minimum price$/i),
      '2000',
    )

    await userEvent.type(
      screen.getByLabelText(/^maximum price$/i),
      '500',
    )

    await userEvent.click(
      screen.getByRole('button', { name: /apply filters/i }),
    )

    expect(
      await screen.findByRole('alert'),
    ).toHaveTextContent(
      /minimum price cannot exceed maximum price/i,
    )
  })

  it('clears applied filters and retrieves upcoming events', async () => {
    createSession()
    renderDashboard('/?venue=Delhi&minPrice=500')

    await userEvent.click(
      screen.getByRole('button', { name: /clear filters/i }),
    )

    await waitFor(() => {
      expect(mockApiRequest).toHaveBeenCalledWith(
        '/events',
        expect.objectContaining({
          token: 'test-jwt-token',
        }),
      )
    })
  })
})

describe('Event date range filters', () => {
  it('searches events within the selected date range', async () => {
    createSession()
    renderDashboard()

    const startDate = '2027-01-01'
    const endDate = '2027-01-31'

    await userEvent.type(
      screen.getByLabelText(/^start date$/i),
      startDate,
    )

    await userEvent.type(
      screen.getByLabelText(/^end date$/i),
      endDate,
    )

    await userEvent.click(
      screen.getByRole('button', { name: /apply filters/i }),
    )

    const expectedParams = new URLSearchParams({
      startDate: new Date(`${startDate}T00:00:00`).toISOString(),
      endDate: new Date(`${endDate}T23:59:59.999`).toISOString(),
    })

    await waitFor(() => {
      expect(mockApiRequest).toHaveBeenCalledWith(
        `/events/search?${expectedParams.toString()}`,
        expect.objectContaining({
          token: 'test-jwt-token',
        }),
      )
    })
  })

  it('rejects a date range where the start date exceeds the end date', async () => {
    createSession()
    renderDashboard()

    await userEvent.type(
      screen.getByLabelText(/^start date$/i),
      '2027-02-01',
    )

    await userEvent.type(
      screen.getByLabelText(/^end date$/i),
      '2027-01-01',
    )

    await userEvent.click(
      screen.getByRole('button', { name: /apply filters/i }),
    )

    expect(
      await screen.findByRole('alert'),
    ).toHaveTextContent(
      /start date cannot be after end date/i,
    )
  })
})

describe('Navbar filter preservation', () => {
  it('preserves advanced filters when searching by event name', async () => {
    createSession()
    renderDashboard('/?venue=Delhi&minPrice=500')

    await userEvent.type(
      screen.getByRole('searchbox', { name: /search events/i }),
      'Music',
    )

    await userEvent.click(
      screen.getByRole('button', { name: /^search events$/i }),
    )

    await waitFor(() => {
      expect(mockApiRequest).toHaveBeenCalledWith(
        '/events/search?name=Music&venue=Delhi&minPrice=500',
        expect.objectContaining({
          token: 'test-jwt-token',
        }),
      )
    })
  })

  it('preserves existing filters when changing event category', async () => {
    createSession()
    renderDashboard('/?name=Music&venue=Delhi&maxPrice=2000')

    await userEvent.click(
      within(
  screen.getByRole('navigation', { name: 'Event categories' }),
).getByRole('link', { name: /^concerts$/i }),
    )

    await waitFor(() => {
      expect(mockApiRequest).toHaveBeenCalledWith(
        '/events/search?name=Music&venue=Delhi&category=concert&maxPrice=2000',
        expect.objectContaining({
          token: 'test-jwt-token',
        }),
      )
    })
  })
})
describe('Event ticket booking', () => {
  it('displays ticket quantity and booking controls', async () => {
    createSession()
    renderDashboard()

    expect(
      await screen.findByLabelText(/ticket quantity/i),
    ).toHaveValue(1)

    expect(
      screen.getByRole('button', { name: /book tickets/i }),
    ).toBeEnabled()
  })

  it('books the selected number of tickets using the API', async () => {
    createSession()

    mockApiRequest
      .mockResolvedValueOnce({ events: [mockEvent] })
      .mockResolvedValueOnce({
        message: 'Booking successful',
        booking: {
          _id: 'booking-123',
          tickets: 2,
          totalPrice: 3000,
          status: 'confirmed',
        },
      })
      .mockResolvedValue({
        events: [
          {
            ...mockEvent,
            seatsAvailable: 98,
          },
        ],
      })

    renderDashboard()

    const quantity = await screen.findByLabelText(/ticket quantity/i)

    await userEvent.clear(quantity)
    await userEvent.type(quantity, '2')

    await userEvent.click(
      screen.getByRole('button', { name: /book tickets/i }),
    )

    await waitFor(() => {
      expect(mockApiRequest).toHaveBeenCalledWith(
        '/events/event-123/book',
        expect.objectContaining({
          method: 'POST',
          token: 'test-jwt-token',
          body: { tickets: 2 },
        }),
      )
    })

    expect(
      await screen.findByText(/booking successful/i),
    ).toBeInTheDocument()

    expect(
      await screen.findByText('98 seats left'),
    ).toBeInTheDocument()
  })

  it('prevents booking when the event is sold out', async () => {
    createSession()

    mockApiRequest.mockResolvedValue({
      events: [{ ...mockEvent, seatsAvailable: 0 }],
    })

    renderDashboard()

    expect(
      await screen.findByRole('button', { name: /book tickets/i }),
    ).toBeDisabled()

    expect(screen.getByText('Sold out')).toBeInTheDocument()
  })

  it('prevents booking more tickets than available seats', async () => {
    createSession()

    mockApiRequest.mockResolvedValue({
      events: [{ ...mockEvent, seatsAvailable: 2 }],
    })

    renderDashboard()

    const quantity = await screen.findByLabelText(/ticket quantity/i)

    await userEvent.clear(quantity)
    await userEvent.type(quantity, '3')

    expect(
      screen.getByRole('button', { name: /book tickets/i }),
    ).toBeDisabled()
  })

  it('prevents booking zero tickets', async () => {
    createSession()
    renderDashboard()

    const quantity = await screen.findByLabelText(/ticket quantity/i)

    await userEvent.clear(quantity)
    await userEvent.type(quantity, '0')

    expect(
      screen.getByRole('button', { name: /book tickets/i }),
    ).toBeDisabled()
  })

  it('prevents booking tickets for an event that has started', async () => {
    createSession()

    mockApiRequest.mockResolvedValue({
      events: [
        {
          ...mockEvent,
          date: new Date(Date.now() - 86400000).toISOString(),
        },
      ],
    })

    renderDashboard()

    expect(
      await screen.findByRole('button', { name: /book tickets/i }),
    ).toBeDisabled()
  })

  it('displays booking errors without confirming the booking', async () => {
    createSession()

    mockApiRequest
      .mockResolvedValueOnce({ events: [mockEvent] })
      .mockRejectedValueOnce(
        new Error('Insufficient available seats'),
      )

    renderDashboard()

    await userEvent.click(
      await screen.findByRole('button', { name: /book tickets/i }),
    )

    expect(
      await screen.findByRole('alert'),
    ).toHaveTextContent('Insufficient available seats')

    expect(
      screen.queryByText(/booking successful/i),
    ).not.toBeInTheDocument()
  })
})