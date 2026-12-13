import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  render,
  screen,
  waitFor,
  fireEvent,
} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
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

// Represent an existing event returned by the backend.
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

// Create a simulated authenticated session.
function createSession(role: 'user' | 'admin') {
  sessionStorage.setItem(
    'evently.session',
    JSON.stringify({
      token: 'test-jwt-token',
      user: {
        id: 'user-123',
        name: 'Test User',
        email: 'test@example.com',
        role,
      },
    }),
  )
}

// Render the actual application at the admin route.
function renderAdminPage() {
  return render(
    <MemoryRouter initialEntries={['/admin']}>
      <App />
    </MemoryRouter>,
  )
}

// Fill the event creation form with valid event information.
async function fillCreateEventForm() {
  await userEvent.type(
    screen.getByLabelText(/^event code$/i),
    'EVT-002',
  )

  await userEvent.type(
    screen.getByLabelText(/^event name$/i),
    'Tech Conference',
  )

  await userEvent.type(
    screen.getByLabelText(/^venue$/i),
    'Delhi Convention Centre',
  )

  await userEvent.selectOptions(
    screen.getByLabelText(/^category$/i),
    'conference',
  )

  fireEvent.change(
    screen.getByLabelText(/^event date and time$/i),
    {
      target: {
        value: '2027-06-15T18:00',
      },
    },
  )

  await userEvent.clear(
    screen.getByLabelText(/^ticket price$/i),
  )

  await userEvent.type(
    screen.getByLabelText(/^ticket price$/i),
    '2000',
  )

  await userEvent.clear(
    screen.getByLabelText(/^available seats$/i),
  )

  await userEvent.type(
    screen.getByLabelText(/^available seats$/i),
    '200',
  )
}

beforeEach(() => {
  sessionStorage.clear()
  mockApiRequest.mockReset()

  mockApiRequest.mockResolvedValue({
    events: [mockEvent],
  })
})

describe('Admin Dashboard', () => {
 it('displays event management controls for administrators', async () => {
  createSession('admin')
  renderAdminPage()

  expect(
    screen.getByRole('heading', { name: /manage events/i }),
  ).toBeInTheDocument()

  expect(
    screen.getByRole('button', { name: /create event/i }),
  ).toBeInTheDocument()

  // Wait for the asynchronous event list to finish loading.
  expect(
    await screen.findAllByRole('button', { name: /edit/i }),
  ).not.toHaveLength(0)
})

  it('redirects unauthenticated users to login', () => {
    renderAdminPage()

    expect(
      screen.getByRole('heading', {
        name: /welcome to evently/i,
      }),
    ).toBeInTheDocument()
    expect(
      screen.queryByRole('heading', {
        name: /manage events/i,
      }),
    ).not.toBeInTheDocument()
  })

  it('prevents normal users from accessing admin controls', async () => {
    createSession('user')
    renderAdminPage()

    expect(
      await screen.findByRole('heading', {
        name: /explore events/i,
        level: 1,
      }),
    ).toBeInTheDocument()

    // Wait for the redirected dashboard to finish loading.
    await waitFor(() => {
      expect(
        screen.queryByText(/loading events/i),
      ).not.toBeInTheDocument()
    })

    expect(
      screen.queryByRole('button', {
        name: /create event/i,
      }),
    ).not.toBeInTheDocument()
  })
})

describe('Admin event management', () => {
  it('fetches and displays existing events', async () => {
    createSession('admin')
    renderAdminPage()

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

  it('creates a new event and refreshes the event list', async () => {
    createSession('admin')

    const newEvent = {
      _id: 'event-456',
      eventCode: 'EVT-002',
      name: 'Tech Conference',
      venue: 'Delhi Convention Centre',
      category: 'conference',
      date: new Date('2027-06-15T18:00').toISOString(),
      ticketPrice: 2000,
      seatsAvailable: 200,
    }

    mockApiRequest
      .mockResolvedValueOnce({
        events: [mockEvent],
      })
      .mockResolvedValueOnce({
        message: 'Event created successfully',
        event: newEvent,
      })
      .mockResolvedValue({
        events: [mockEvent, newEvent],
      })

    renderAdminPage()

    await screen.findByText('Music Festival')

    await userEvent.click(
      screen.getByRole('button', {
        name: /create event/i,
      }),
    )

    await fillCreateEventForm()

    await userEvent.click(
      screen.getByRole('button', {
        name: /^save event$/i,
      }),
    )

    await waitFor(() => {
      expect(mockApiRequest).toHaveBeenCalledWith(
        '/events',
        expect.objectContaining({
          method: 'POST',
          token: 'test-jwt-token',
          body: {
            eventCode: 'EVT-002',
            name: 'Tech Conference',
            venue: 'Delhi Convention Centre',
            category: 'conference',
            date: newEvent.date,
            ticketPrice: 2000,
            seatsAvailable: 200,
          },
        }),
      )
    })

    expect(
      await screen.findByText('Tech Conference'),
    ).toBeInTheDocument()
  })

  it('updates an existing event without directly modifying seats', async () => {
    createSession('admin')

    const updatedEvent = {
      ...mockEvent,
      name: 'Updated Music Festival',
    }

    mockApiRequest
      .mockResolvedValueOnce({
        events: [mockEvent],
      })
      .mockResolvedValueOnce({
        message: 'Event updated successfully',
        event: updatedEvent,
      })
      .mockResolvedValue({
        events: [updatedEvent],
      })

    renderAdminPage()

    await userEvent.click(
      await screen.findByRole('button', {
        name: /^edit event$/i,
      }),
    )

    const eventName = screen.getByLabelText(/^event name$/i)

    expect(eventName).toHaveValue('Music Festival')

    expect(
      screen.queryByLabelText(/^available seats$/i),
    ).not.toBeInTheDocument()

    await userEvent.clear(eventName)

    await userEvent.type(
      eventName,
      'Updated Music Festival',
    )

    await userEvent.click(
      screen.getByRole('button', {
        name: /^save changes$/i,
      }),
    )

    await waitFor(() => {
      expect(mockApiRequest).toHaveBeenCalledWith(
        '/events/event-123',
        expect.objectContaining({
          method: 'PUT',
          token: 'test-jwt-token',
          body: expect.objectContaining({
            name: 'Updated Music Festival',
          }),
        }),
      )
    })

    const updateRequest = mockApiRequest.mock.calls.find(
      ([endpoint, options]) =>
        endpoint === '/events/event-123' &&
        options?.method === 'PUT',
    )

    expect(updateRequest?.[1]?.body).not.toHaveProperty(
      'seatsAvailable',
    )

    expect(
      await screen.findByText('Updated Music Festival'),
    ).toBeInTheDocument()
  })

  it('deletes an event only after explicit confirmation', async () => {
    createSession('admin')

    mockApiRequest
      .mockResolvedValueOnce({
        events: [mockEvent],
      })
      .mockResolvedValueOnce({
        message: 'Event deleted successfully',
      })
      .mockResolvedValue({
        events: [],
      })

    renderAdminPage()

    await userEvent.click(
      await screen.findByRole('button', {
        name: /^delete event$/i,
      }),
    )

    expect(
      mockApiRequest.mock.calls.some(
        ([, options]) => options?.method === 'DELETE',
      ),
    ).toBe(false)

    await userEvent.click(
      screen.getByRole('button', {
        name: /^confirm delete$/i,
      }),
    )

    await waitFor(() => {
      expect(mockApiRequest).toHaveBeenCalledWith(
        '/events/event-123',
        expect.objectContaining({
          method: 'DELETE',
          token: 'test-jwt-token',
        }),
      )
    })

    await waitFor(() => {
      expect(
        screen.queryByText('Music Festival'),
      ).not.toBeInTheDocument()
    })
  })

  it('allows administrators to dismiss deletion confirmation', async () => {
    createSession('admin')
    renderAdminPage()

    await userEvent.click(
      await screen.findByRole('button', {
        name: /^delete event$/i,
      }),
    )

    await userEvent.click(
      screen.getByRole('button', {
        name: /^keep event$/i,
      }),
    )

    expect(
      screen.getByText('Music Festival'),
    ).toBeInTheDocument()

    expect(
      mockApiRequest.mock.calls.some(
        ([, options]) => options?.method === 'DELETE',
      ),
    ).toBe(false)
  })

  it('adds seats to an existing event and refreshes availability', async () => {
    createSession('admin')

    const updatedEvent = {
      ...mockEvent,
      seatsAvailable: 150,
    }

    mockApiRequest
      .mockResolvedValueOnce({
        events: [mockEvent],
      })
      .mockResolvedValueOnce({
        message: 'Seats added successfully',
        event: updatedEvent,
      })
      .mockResolvedValue({
        events: [updatedEvent],
      })

    renderAdminPage()

    await userEvent.click(
      await screen.findByRole('button', {
        name: /^add seats$/i,
      }),
    )

    const seats = screen.getByLabelText(/^additional seats$/i)

    await userEvent.clear(seats)
    await userEvent.type(seats, '50')

    await userEvent.click(
      screen.getByRole('button', {
        name: /^save seats$/i,
      }),
    )

    await waitFor(() => {
      expect(mockApiRequest).toHaveBeenCalledWith(
        '/events/event-123/add-seats',
        expect.objectContaining({
          method: 'POST',
          token: 'test-jwt-token',
          body: {
            seats: 50,
          },
        }),
      )
    })

    expect(
      await screen.findByText('150 seats available'),
    ).toBeInTheDocument()
  })

  it('prevents adding an invalid number of seats', async () => {
    createSession('admin')
    renderAdminPage()

    await userEvent.click(
      await screen.findByRole('button', {
        name: /^add seats$/i,
      }),
    )

    const seats = screen.getByLabelText(/^additional seats$/i)

    await userEvent.clear(seats)
    await userEvent.type(seats, '0')

    expect(
      screen.getByRole('button', {
        name: /^save seats$/i,
      }),
    ).toBeDisabled()
  })

  it('displays server validation errors when event creation fails', async () => {
    createSession('admin')

    mockApiRequest
      .mockResolvedValueOnce({
        events: [mockEvent],
      })
      .mockRejectedValueOnce(
        new Error('Event code already exists'),
      )

    renderAdminPage()

    await screen.findByText('Music Festival')

    await userEvent.click(
      screen.getByRole('button', {
        name: /create event/i,
      }),
    )

    await fillCreateEventForm()

    await userEvent.click(
      screen.getByRole('button', {
        name: /^save event$/i,
      }),
    )

    expect(
      await screen.findByRole('alert'),
    ).toHaveTextContent('Event code already exists')
  })
})