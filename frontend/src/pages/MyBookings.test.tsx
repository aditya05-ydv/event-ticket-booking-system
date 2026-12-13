import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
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

// Represent a confirmed booking for an upcoming event.
const mockBooking = {
  _id: 'booking-123',
  user: 'user-123',
  event: {
    _id: 'event-123',
    eventCode: 'EVT-001',
    name: 'Music Festival',
    venue: 'Delhi Stadium',
    category: 'concert',
    date: new Date(Date.now() + 86400000 * 30).toISOString(),
  },
  tickets: 2,
  ticketPriceAtBooking: 1500,
  totalPrice: 3000,
  status: 'confirmed',
  createdAt: new Date().toISOString(),
  cancelledAt: null,
}

// Simulate an authenticated user session.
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

function renderMyBookings() {
  return render(
    <MemoryRouter initialEntries={['/my-bookings']}>
      <App />
    </MemoryRouter>,
  )
}

beforeEach(() => {
  sessionStorage.clear()
  mockApiRequest.mockReset()

  mockApiRequest.mockResolvedValue({
    bookings: [mockBooking],
  })
})

describe('My Bookings', () => {
  it('fetches and displays the authenticated user booking history', async () => {
    createSession()
    renderMyBookings()

    expect(
      await screen.findByText('Music Festival'),
    ).toBeInTheDocument()

    expect(screen.getByText('Delhi Stadium')).toBeInTheDocument()
    expect(screen.getByText(/^2 tickets$/i)).toBeInTheDocument()
    expect(screen.getByText(/3,000/)).toBeInTheDocument()
    expect(screen.getByText(/^confirmed$/i)).toBeInTheDocument()

    expect(mockApiRequest).toHaveBeenCalledWith(
      '/bookings/me',
      expect.objectContaining({
        token: 'test-jwt-token',
      }),
    )
  })

  it('displays an empty state when the user has no bookings', async () => {
    createSession()

    mockApiRequest.mockResolvedValue({
      bookings: [],
    })

    renderMyBookings()

    expect(
      await screen.findByText(/no bookings found/i),
    ).toBeInTheDocument()
  })

  it('displays an error when booking history cannot be retrieved', async () => {
    createSession()

    mockApiRequest.mockRejectedValue(
      new Error('Unable to load bookings'),
    )

    renderMyBookings()

    expect(
      await screen.findByRole('alert'),
    ).toHaveTextContent('Unable to load bookings')
  })

  it('cancels an eligible booking and refreshes its status', async () => {
    createSession()

    const cancelledBooking = {
      ...mockBooking,
      status: 'cancelled',
      cancelledAt: new Date().toISOString(),
    }

    mockApiRequest
      .mockResolvedValueOnce({
        bookings: [mockBooking],
      })
      .mockResolvedValueOnce({
        message: 'Booking cancelled successfully',
        booking: cancelledBooking,
      })
      .mockResolvedValue({
        bookings: [cancelledBooking],
      })

    renderMyBookings()

    await userEvent.click(
      await screen.findByRole('button', {
        name: /cancel booking/i,
      }),
    )

    // Verify confirmation is required before cancellation.
    expect(
      screen.getByRole('alertdialog'),
    ).toBeInTheDocument()

    expect(mockApiRequest).not.toHaveBeenCalledWith(
      '/bookings/booking-123/cancel',
      expect.anything(),
    )

    await userEvent.click(
      screen.getByRole('button', {
        name: 'Yes, Cancel',
      }),
    )

    await waitFor(() => {
      expect(mockApiRequest).toHaveBeenCalledWith(
        '/bookings/booking-123/cancel',
        expect.objectContaining({
          method: 'POST',
          token: 'test-jwt-token',
        }),
      )
    })

    expect(
      await screen.findByText(/^cancelled$/i),
    ).toBeInTheDocument()

    expect(
      screen.queryByRole('button', {
        name: /cancel booking/i,
      }),
    ).not.toBeInTheDocument()
  })

  it('preserves the booking when the user chooses Keep Booking', async () => {
    createSession()
    renderMyBookings()

    await userEvent.click(
      await screen.findByRole('button', {
        name: /cancel booking/i,
      }),
    )

    expect(
      screen.getByRole('alertdialog'),
    ).toBeInTheDocument()

    await userEvent.click(
      screen.getByRole('button', {
        name: 'Keep Booking',
      }),
    )

    expect(
      screen.queryByRole('alertdialog'),
    ).not.toBeInTheDocument()

    expect(
      screen.getByText(/^confirmed$/i),
    ).toBeInTheDocument()

    // Dismissing the popup must not send a cancellation request.
    expect(mockApiRequest).not.toHaveBeenCalledWith(
      '/bookings/booking-123/cancel',
      expect.anything(),
    )

    expect(
      screen.getByRole('button', {
        name: /cancel booking/i,
      }),
    ).toBeEnabled()
  })

  it('prevents cancellation after an event has started', async () => {
    createSession()

    mockApiRequest.mockResolvedValue({
      bookings: [
        {
          ...mockBooking,
          event: {
            ...mockBooking.event,
            date: new Date(Date.now() - 86400000).toISOString(),
          },
        },
      ],
    })

    renderMyBookings()

    await screen.findByText('Music Festival')

    expect(
      screen.queryByRole('button', {
        name: /cancel booking/i,
      }),
    ).not.toBeInTheDocument()
  })

  it('prevents repeated cancellation of an already cancelled booking', async () => {
    createSession()

    mockApiRequest.mockResolvedValue({
      bookings: [
        {
          ...mockBooking,
          status: 'cancelled',
          cancelledAt: new Date().toISOString(),
        },
      ],
    })

    renderMyBookings()

    expect(
      await screen.findByText(/^cancelled$/i),
    ).toBeInTheDocument()

    expect(
      screen.queryByRole('button', {
        name: /cancel booking/i,
      }),
    ).not.toBeInTheDocument()
  })

  it('displays cancellation errors without changing booking status', async () => {
    createSession()

    mockApiRequest
      .mockResolvedValueOnce({
        bookings: [mockBooking],
      })
      .mockRejectedValueOnce(
        new Error('Unable to cancel booking'),
      )

    renderMyBookings()

    await userEvent.click(
      await screen.findByRole('button', {
        name: /cancel booking/i,
      }),
    )

    // Confirm cancellation before testing the API failure.
    await userEvent.click(
      screen.getByRole('button', {
        name: 'Yes, Cancel',
      }),
    )

    expect(
      await screen.findByRole('alert'),
    ).toHaveTextContent('Unable to cancel booking')

    expect(
      screen.getByText(/^confirmed$/i),
    ).toBeInTheDocument()
  })

  it('redirects unauthenticated users to the login page', () => {
    renderMyBookings()

    expect(
      screen.getByRole('heading', {
        name: /welcome to evently/i,
      }),
    ).toBeInTheDocument()

    expect(mockApiRequest).not.toHaveBeenCalled()
  })
})