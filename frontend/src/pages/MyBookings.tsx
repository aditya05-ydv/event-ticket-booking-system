import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'

import { useAuth } from '../auth/useAuth'
import { apiRequest } from '../services/api'

interface Booking {
  _id: string
  event: {
    _id: string
    eventCode: string
    name: string
    venue: string
    category: string
    date: string
  }
  tickets: number
  ticketPriceAtBooking: number
  totalPrice: number
  status: 'confirmed' | 'cancelled'
  createdAt: string
  cancelledAt: string | null
}

interface BookingsResponse {
  bookings: Booking[]
}

interface CancellationResponse {
  message: string
  booking: {
    status: 'cancelled'
    cancelledAt: string
  }
}

interface BookingsResult {
  token: string
  bookings: Booking[]
  error: string
}

const currencyFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
})

// Display dates consistently throughout the booking history.
function formatDate(value: string) {
  return new Date(value).toLocaleString('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  })
}

function MyBookings() {
  const { token } = useAuth()

  const [result, setResult] = useState<BookingsResult | null>(null)
  const [refreshVersion, setRefreshVersion] = useState(0)
  const [cancellingId, setCancellingId] = useState<string | null>(null)
  // Store the booking awaiting cancellation confirmation.
const [pendingCancellation, setPendingCancellation] =
  useState<Booking | null>(null)
  const [actionError, setActionError] = useState('')
  const [success, setSuccess] = useState('')
  const [currentTime, setCurrentTime] = useState(() => Date.now())

  // Retrieve booking history for the authenticated user.
  useEffect(() => {
    if (!token) return

    const controller = new AbortController()

    apiRequest<BookingsResponse>('/bookings/me', {
      token,
      signal: controller.signal,
    })
      .then((response) => {
        if (controller.signal.aborted) return

        setResult({
          token,
          bookings: response.bookings,
          error: '',
        })
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return

        setResult({
          token,
          bookings: [],
          error:
            error instanceof Error
              ? error.message
              : 'Unable to load bookings. Please try again.',
        })
      })

    return () => controller.abort()
  }, [token, refreshVersion])

  // Prevent another user's booking history from being displayed.
  const currentResult = result?.token === token ? result : null

  const bookings = currentResult?.bookings ?? []
  const isLoading = Boolean(token) && !currentResult
  const loadError = currentResult?.error ?? ''

  // Find the next event start time to update cancellation eligibility.
  const nextEventStart = bookings.reduce((nearest, booking) => {
    const startTime = new Date(booking.event.date).getTime()

    if (
      booking.status === 'confirmed' &&
      startTime > currentTime
    ) {
      return Math.min(nearest, startTime)
    }

    return nearest
  }, Infinity)

  useEffect(() => {
    if (!Number.isFinite(nextEventStart)) return

    const timer = window.setTimeout(
      () => setCurrentTime(Date.now()),
      Math.min(
        Math.max(0, nextEventStart - Date.now()),
        2147483647,
      ),
    )

    return () => window.clearTimeout(timer)
  }, [nextEventStart, currentTime])

  // Cancel only confirmed bookings before their event starts.
  async function handleCancelBooking(
  booking: Booking,
  cancellationTime: number,
) {
  if (!token || cancellingId || booking.status !== 'confirmed') {
    return
  }

  setActionError('')
  setSuccess('')

  // Validate eligibility using the actual cancellation request time.
  if (new Date(booking.event.date).getTime() <= cancellationTime) {
    setCurrentTime(cancellationTime)
    setActionError('This event has already started.')
    return
  }

  setCancellingId(booking._id)

  try {
    const response = await apiRequest<CancellationResponse>(
      `/bookings/${booking._id}/cancel`,
      {
        method: 'POST',
        token,
      },
    )

    // Preserve populated event details while updating the booking status.
    setResult((previous) => {
      if (!previous || previous.token !== token) {
        return previous
      }

      return {
        ...previous,
        bookings: previous.bookings.map((item) =>
          item._id === booking._id
            ? {
                ...item,
                status: 'cancelled',
                cancelledAt: response.booking.cancelledAt,
              }
            : item,
        ),
      }
    })

    setSuccess('Booking cancelled successfully.')

    // Synchronize booking history with the latest server state.
    setRefreshVersion((previous) => previous + 1)
  } catch (error: unknown) {
    setActionError(
      error instanceof Error
        ? error.message
        : 'Unable to cancel booking. Please try again.',
    )
  } finally {
    setCancellingId(null)
  }
}

  return (
    <section className="mx-auto max-w-6xl px-5 py-8 lg:px-10">
      {/* Confirm cancellation before sending the request. */}
{pendingCancellation && (
  <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
    <div
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="cancel-dialog-title"
      className="w-full max-w-md rounded-3xl bg-white p-7 text-center shadow-2xl"
    >
      <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-red-50 text-3xl text-red-600">
        ⚠
      </div>

      <h2
        id="cancel-dialog-title"
        className="text-2xl font-bold text-gray-900"
      >
        Cancel your booking?
      </h2>

      <p className="mt-3 text-gray-500">
        Are you sure you want to cancel your booking for{' '}
        <strong>{pendingCancellation.event.name}</strong>?
        This action cannot be undone.
      </p>

      <div className="mt-7 grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => setPendingCancellation(null)}
          className="cursor-pointer rounded-xl border border-gray-300 px-4 py-3 font-semibold text-gray-700 hover:bg-gray-100"
        >
          Keep Booking
        </button>

        <button
          type="button"
          onClick={() => {
            const booking = pendingCancellation

            setPendingCancellation(null)
            void handleCancelBooking(booking, Date.now())
          }}
          className="cursor-pointer rounded-xl bg-red-600 px-4 py-3 font-semibold text-white hover:bg-red-700"
        >
          Yes, Cancel
        </button>
      </div>
    </div>
  </div>
)}

      {/* Booking history introduction */}
      <div className="mb-8 rounded-3xl bg-gradient-to-r from-[#7024F8] to-[#42159A] px-8 py-10 text-white">
        <p className="mb-3 text-sm font-semibold uppercase tracking-widest text-purple-200">
          Your experiences
        </p>

        <h1 className="text-4xl font-bold">
          My Bookings
        </h1>

        <p className="mt-3 text-purple-100">
          View your tickets, manage reservations and track your booking history.
        </p>

        <Link
          to="/"
          className="mt-5 inline-block rounded-full bg-white px-5 py-3 text-sm font-semibold text-[#7024F8] hover:bg-purple-50"
        >
          Explore More Events
        </Link>
      </div>

      {isLoading && (
        <div
          role="status"
          className="rounded-2xl bg-white p-10 text-center text-gray-500"
        >
          Loading your bookings...
        </div>
      )}

      {loadError && (
        <div
          role="alert"
          className="mb-6 rounded-xl border border-red-200 bg-red-50 p-4 text-red-700"
        >
          {loadError}
        </div>
      )}

      {actionError && (
        <div
          role="alert"
          className="mb-6 rounded-xl border border-red-200 bg-red-50 p-4 text-red-700"
        >
          {actionError}
        </div>
      )}

      {success && (
        <div
          role="status"
          className="mb-6 rounded-xl border border-green-200 bg-green-50 p-4 text-green-700"
        >
          {success}
        </div>
      )}

      {!isLoading && !loadError && bookings.length === 0 && (
        <div className="rounded-2xl border border-gray-200 bg-white p-12 text-center">
          <h2 className="text-2xl font-bold text-gray-900">
            No bookings found
          </h2>

          <p className="mt-3 text-gray-500">
            You haven't booked any events yet. Discover your next experience.
          </p>

          <Link
            to="/"
            className="mt-6 inline-block rounded-full bg-[#7024F8] px-6 py-3 font-semibold text-white hover:bg-[#591BC7]"
          >
            Browse Events
          </Link>
        </div>
      )}

      {/* Display confirmed and cancelled bookings. */}
      <div className="space-y-5">
        {bookings.map((booking) => {
          const hasStarted =
            new Date(booking.event.date).getTime() <= currentTime

          const canCancel =
            booking.status === 'confirmed' && !hasStarted

          return (
            <article
              key={booking._id}
              className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm"
            >
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-gray-100 bg-gray-50 p-5">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                    Booking reference
                  </p>

                  <p className="mt-1 break-all font-mono text-sm text-gray-700">
                    {booking._id}
                  </p>
                </div>

                <span
                  className={`rounded-full px-4 py-2 text-sm font-semibold capitalize ${
                    booking.status === 'confirmed'
                      ? 'bg-green-100 text-green-700'
                      : 'bg-red-100 text-red-700'
                  }`}
                >
                  {booking.status}
                </span>
              </div>

              <div className="p-6">
                <div className="mb-6">
                  <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-[#7024F8]">
                    {booking.event.category}
                  </p>

                  <h2 className="text-2xl font-bold text-gray-900">
                    {booking.event.name}
                  </h2>

                  <p className="mt-2 text-gray-600">
                    {booking.event.venue}
                  </p>

                  <p className="mt-1 text-sm text-gray-500">
                    {booking.event.eventCode}
                  </p>
                </div>

                <div className="grid gap-5 rounded-xl bg-gray-50 p-5 sm:grid-cols-2 lg:grid-cols-4">
                  <div>
                    <p className="text-xs font-semibold text-gray-500">
                      Event date
                    </p>

                    <p className="mt-2 text-sm font-semibold text-gray-800">
                      {formatDate(booking.event.date)}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs font-semibold text-gray-500">
                      Ticket quantity
                    </p>

                    <p className="mt-2 font-semibold text-gray-800">
                      {booking.tickets}{' '}
                      {booking.tickets === 1 ? 'ticket' : 'tickets'}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs font-semibold text-gray-500">
                      Price per ticket
                    </p>

                    <p className="mt-2 font-semibold text-gray-800">
                      {currencyFormatter.format(
                        booking.ticketPriceAtBooking,
                      )}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs font-semibold text-gray-500">
                      Total booking price
                    </p>

                    <p className="mt-2 text-xl font-bold text-[#7024F8]">
                      {currencyFormatter.format(booking.totalPrice)}
                    </p>
                  </div>
                </div>

                <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <p className="text-sm text-gray-500">
                      Booked on {formatDate(booking.createdAt)}
                    </p>

                    {booking.cancelledAt && (
                      <p className="mt-1 text-sm text-gray-500">
                        Cancelled on {formatDate(booking.cancelledAt)}
                      </p>
                    )}
                  </div>

                  {canCancel && (
                    <button
                      type="button"
                      disabled={cancellingId !== null}
                      onClick={() => setPendingCancellation(booking)}
                      className="cursor-pointer rounded-full border border-red-200 px-5 py-3 text-sm font-semibold text-red-600 transition-colors hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {cancellingId === booking._id
                        ? 'Cancelling...'
                        : 'Cancel Booking'}
                    </button>
                  )}

                  {hasStarted && booking.status === 'confirmed' && (
                    <p className="text-sm font-medium text-gray-500">
                      Cancellation period ended
                    </p>
                  )}
                </div>
              </div>
            </article>
          )
        })}
      </div>
    </section>
  )
}

export default MyBookings