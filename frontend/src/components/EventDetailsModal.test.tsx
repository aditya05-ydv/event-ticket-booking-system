import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import EventDetailsModal from './EventDetailsModal'

const mockEvent = {
  _id: 'event-123',
  eventCode: 'EVT-001',
  name: 'Music Festival',
  venue: 'Delhi Stadium',
  category: 'concert' as const,
  date: new Date(Date.now() + 86400000 * 7).toISOString(),
  ticketPrice: 1500,
  seatsAvailable: 100,
}

beforeEach(() => {
  // Simulate native dialog methods in the test environment.
  vi.spyOn(HTMLDialogElement.prototype, 'showModal')
    .mockImplementation(function (this: HTMLDialogElement) {
      this.setAttribute('open', '')
    })

  vi.spyOn(HTMLDialogElement.prototype, 'close')
    .mockImplementation(function (this: HTMLDialogElement) {
      this.removeAttribute('open')
    })
})

afterEach(() => {
  vi.restoreAllMocks()
})

describe('Event Details Modal', () => {
  it('displays the selected event information', () => {
    render(
      <EventDetailsModal
        event={mockEvent}
        onClose={vi.fn()}
        onBook={vi.fn()}
      />,
    )

    expect(screen.getByRole('dialog')).toBeInTheDocument()

    expect(
      screen.getByRole('heading', { name: 'Music Festival' }),
    ).toBeInTheDocument()

    expect(screen.getByText('Delhi Stadium')).toBeInTheDocument()

    expect(
      screen.getByText('100 seats available'),
    ).toBeInTheDocument()

    expect(screen.getByText(/1,500/)).toBeInTheDocument()

    expect(
      screen.getByText(/EVT-001/),
    ).toBeInTheDocument()

    expect(
      screen.getByRole('button', { name: 'Book Tickets' }),
    ).toBeEnabled()
  })

  it('closes the modal when the close button is clicked', async () => {
    const onClose = vi.fn()

    render(
      <EventDetailsModal
        event={mockEvent}
        onClose={onClose}
        onBook={vi.fn()}
      />,
    )

    await userEvent.click(
      screen.getByRole('button', {
        name: 'Close event details',
      }),
    )

    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('calls the booking action for an available event', async () => {
    const onBook = vi.fn()

    render(
      <EventDetailsModal
        event={mockEvent}
        onClose={vi.fn()}
        onBook={onBook}
      />,
    )

    await userEvent.click(
      screen.getByRole('button', {
        name: 'Book Tickets',
      }),
    )

    expect(onBook).toHaveBeenCalledTimes(1)
  })

  it('prevents booking when the event is sold out', async () => {
    const onBook = vi.fn()

    render(
      <EventDetailsModal
        event={{
          ...mockEvent,
          seatsAvailable: 0,
        }}
        onClose={vi.fn()}
        onBook={onBook}
      />,
    )

    const bookingButton = screen.getByRole('button', {
      name: 'Sold Out',
    })

    expect(bookingButton).toBeDisabled()

    await userEvent.click(bookingButton)

    expect(onBook).not.toHaveBeenCalled()
  })

  it('prevents booking after the event has started', async () => {
    const onBook = vi.fn()

    render(
      <EventDetailsModal
        event={{
          ...mockEvent,
          date: new Date(Date.now() - 86400000).toISOString(),
        }}
        onClose={vi.fn()}
        onBook={onBook}
      />,
    )

    const bookingButton = screen.getByRole('button', {
      name: 'Event Started',
    })

    expect(bookingButton).toBeDisabled()

    await userEvent.click(bookingButton)

    expect(onBook).not.toHaveBeenCalled()
  })
})