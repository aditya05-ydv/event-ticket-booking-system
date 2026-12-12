import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'

import { useAuth } from '../auth/useAuth'
import { apiRequest } from '../services/api'

interface TicketBookingProps {
  eventId: string
  eventName: string
  ticketPrice: number
  seatsAvailable: number
  eventDate: string
  onBooked: () => void
}

interface BookingResponse {
  message: string
}

const currencyFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
})

function TicketBooking({
  eventId,
  eventName,
  ticketPrice,
  seatsAvailable,
  eventDate,
  onBooked,
}: TicketBookingProps) {
  const { token } = useAuth()

  const [quantity, setQuantity] = useState('1')
  const [isBooking, setIsBooking] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [currentTime, setCurrentTime] = useState(() => Date.now())

  const tickets = Number(quantity)
  const eventStartTime = new Date(eventDate).getTime()

  const hasStarted = eventStartTime <= currentTime
  const isSoldOut = seatsAvailable <= 0

  // Disable booking when an event starts while the page is open.
  useEffect(() => {
    const remainingTime = eventStartTime - currentTime

    if (remainingTime <= 0) return

    const timer = window.setTimeout(
      () => setCurrentTime(Date.now()),
      Math.min(remainingTime, 2147483647),
    )

    return () => window.clearTimeout(timer)
  }, [eventStartTime, currentTime])

  // Calculate monetary values in paise to avoid rounding errors.
  const totalPaise = Math.round(ticketPrice * 100) * tickets

  const isValidQuantity =
    Number.isSafeInteger(tickets) &&
    tickets >= 1 &&
    tickets <= seatsAvailable &&
    Number.isSafeInteger(totalPaise)

  const canBook =
    Boolean(token) &&
    !hasStarted &&
    !isSoldOut &&
    isValidQuantity &&
    !isBooking

  async function handleBooking(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (!canBook || !token) return

    setError('')
    setSuccess('')

    // Recheck the start time immediately before submitting.
    if (eventStartTime <= Date.now()) {
      setCurrentTime(Date.now())
      setError('This event has already started.')
      return
    }

    setIsBooking(true)

    try {
      await apiRequest<BookingResponse>(
        `/events/${eventId}/book`,
        {
          method: 'POST',
          token,
          body: { tickets },
        },
      )

      setSuccess('Booking successful! View your tickets in My Bookings.')
      setQuantity('1')

      // Refresh seat availability after a successful booking.
      onBooked()
    } catch (error: unknown) {
      setError(
        error instanceof Error
          ? error.message
          : 'Unable to complete your booking. Please try again.',
      )
    } finally {
      setIsBooking(false)
    }
  }

  return (
    <form
      onSubmit={handleBooking}
      className="space-y-4 border-t border-gray-100 pt-4"
    >
      <div className="flex items-center justify-between gap-4">
        <label
          htmlFor={`quantity-${eventId}`}
          className="text-sm font-semibold text-gray-700"
        >
          Ticket quantity
        </label>

        <input
          id={`quantity-${eventId}`}
          aria-label={`Ticket quantity for ${eventName}`}
          type="number"
          min="1"
          max={seatsAvailable}
          step="1"
          required
          value={quantity}
          disabled={isSoldOut || hasStarted || isBooking}
          onChange={(event) => {
            setQuantity(event.target.value)
            setError('')
            setSuccess('')
          }}
          className="w-24 rounded-lg border border-gray-300 px-3 py-2 text-center outline-none focus:border-[#7024F8] disabled:bg-gray-100"
        />
      </div>

      <div className="flex items-center justify-between rounded-xl bg-purple-50 p-3">
        <span className="text-sm font-medium text-gray-600">
          Total price
        </span>

        <span className="text-lg font-bold text-[#7024F8]">
          {currencyFormatter.format(
            isValidQuantity ? totalPaise / 100 : 0,
          )}
        </span>
      </div>

      {!isValidQuantity && !isSoldOut && !hasStarted && (
        <p className="text-xs text-red-600">
          Please enter a valid quantity between 1 and {seatsAvailable}.
        </p>
      )}

      {hasStarted && (
        <p className="text-sm font-medium text-gray-500">
          This event has already started.
        </p>
      )}

      {error && (
        <p
          role="alert"
          className="rounded-lg bg-red-50 p-3 text-sm text-red-700"
        >
          {error}
        </p>
      )}

      {success && (
        <p
          role="status"
          className="rounded-lg bg-green-50 p-3 text-sm text-green-700"
        >
          {success}
        </p>
      )}

      <button
        type="submit"
        disabled={!canBook}
        className="w-full cursor-pointer rounded-xl bg-[#7024F8] px-5 py-3 font-semibold text-white transition-colors hover:bg-[#591BC7] disabled:cursor-not-allowed disabled:bg-gray-300"
      >
        {isBooking ? 'Booking...' : 'Book Tickets'}
      </button>
    </form>
  )
}

export default TicketBooking