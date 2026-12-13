import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'

import { useAuth } from '../auth/useAuth'
import { apiRequest } from '../services/api'

type EventCategory =
  | 'concert'
  | 'conference'
  | 'sports'
  | 'theatre'

interface Event {
  _id: string
  eventCode: string
  name: string
  venue: string
  category: EventCategory
  date: string
  ticketPrice: number
  seatsAvailable: number
}

interface EventsResponse {
  events: Event[]
}

interface MutationResponse {
  message: string
}

interface EventsResult {
  token: string
  version: number
  events: Event[]
  error: string
}

type ActivePanel =
  | { type: 'create' }
  | { type: 'edit'; event: Event }
  | { type: 'delete'; event: Event }
  | { type: 'seats'; event: Event }
  | null

const categories: EventCategory[] = [
  'concert',
  'conference',
  'sports',
  'theatre',
]

const currencyFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
})

const inputClass =
  'w-full rounded-xl border border-gray-300 px-4 py-3 font-normal outline-none focus:border-[#7024F8] disabled:bg-gray-100'

const primaryButtonClass =
  'cursor-pointer rounded-xl bg-[#7024F8] px-5 py-3 font-semibold text-white transition-colors hover:bg-[#591BC7] disabled:cursor-not-allowed disabled:opacity-50'

const secondaryButtonClass =
  'cursor-pointer rounded-xl border border-gray-300 px-5 py-3 font-semibold text-gray-700 transition-colors hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-50'

// Convert an ISO timestamp into a local datetime input value.
function toLocalDateTime(value: string) {
  const date = new Date(value)

  const localDate = new Date(
    date.getTime() - date.getTimezoneOffset() * 60000,
  )

  return localDate.toISOString().slice(0, 16)
}

function AdminDashboard() {
  const { token, user, logout } = useAuth()
  const navigate = useNavigate()

  const [result, setResult] = useState<EventsResult | null>(null)
  const [refreshVersion, setRefreshVersion] = useState(0)
  const [panel, setPanel] = useState<ActivePanel>(null)
  const [additionalSeats, setAdditionalSeats] = useState('1')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [actionError, setActionError] = useState('')
  const [success, setSuccess] = useState('')

  // Retrieve upcoming events for administrative management.
  useEffect(() => {
    if (!token) return

    const controller = new AbortController()

    apiRequest<EventsResponse>('/events', {
      token,
      signal: controller.signal,
    })
      .then((response) => {
        if (controller.signal.aborted) return

        setResult({
          token,
          version: refreshVersion,
          events: response.events,
          error: '',
        })
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return

        setResult((previous) => ({
          token,
          version: refreshVersion,
          events:
            previous?.token === token
              ? previous.events
              : [],
          error:
            error instanceof Error
              ? error.message
              : 'Unable to load events. Please try again.',
        }))
      })

    return () => controller.abort()
  }, [token, refreshVersion])

  const currentResult = result?.token === token ? result : null

  const events = currentResult?.events ?? []
  const loadError = currentResult?.error ?? ''

  const isLoading =
    Boolean(token) &&
    currentResult?.version !== refreshVersion

  const isBusy = isSubmitting || isLoading

  const editingEvent =
    panel?.type === 'edit' ? panel.event : null

  const seatsToAdd = Number(additionalSeats)

  const validAdditionalSeats =
    panel?.type === 'seats' &&
    Number.isSafeInteger(seatsToAdd) &&
    seatsToAdd >= 1 &&
    Number.isSafeInteger(
      panel.event.seatsAvailable + seatsToAdd,
    )

  // Reset action-specific state when opening a management panel.
  function openPanel(nextPanel: ActivePanel) {
    setActionError('')
    setSuccess('')
    setAdditionalSeats('1')
    setPanel(nextPanel)
  }

  function handleLogout() {
    logout()
    navigate('/', { replace: true })
  }

  // Centralize administrative mutations and refresh the event list.
  async function runMutation(
    endpoint: string,
    method: 'POST' | 'PUT' | 'DELETE',
    body?: unknown,
  ) {
    if (!token || isBusy) return

    setActionError('')
    setSuccess('')
    setIsSubmitting(true)

    try {
      const response = await apiRequest<MutationResponse>(
        endpoint,
        {
          method,
          token,
          body,
        },
      )

      setSuccess(response.message)
      setPanel(null)

      // Retrieve the authoritative event state after every mutation.
      setRefreshVersion((previous) => previous + 1)
    } catch (error: unknown) {
      setActionError(
        error instanceof Error
          ? error.message
          : 'Unable to complete the operation. Please try again.',
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  // Handle both event creation and editing using the same form.
  async function handleSaveEvent(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault()

    if (
      !panel ||
      (panel.type !== 'create' && panel.type !== 'edit') ||
      isBusy
    ) {
      return
    }

    setActionError('')

    const formData = new FormData(event.currentTarget)

    const eventCode = String(
      formData.get('eventCode') ?? '',
    ).trim()

    const name = String(formData.get('name') ?? '').trim()
    const venue = String(formData.get('venue') ?? '').trim()

    const category = String(
      formData.get('category') ?? '',
    ) as EventCategory

    const dateValue = String(formData.get('date') ?? '')

    const priceValue = String(
      formData.get('ticketPrice') ?? '',
    )

    const ticketPrice = Number(priceValue)
    const eventDate = new Date(dateValue)

    if (!eventCode || !name || !venue) {
      setActionError(
        'Event code, name and venue are required.',
      )
      return
    }

    if (!categories.includes(category)) {
      setActionError('Please select a valid event category.')
      return
    }

    if (Number.isNaN(eventDate.getTime())) {
      setActionError('Please enter a valid event date and time.')
      return
    }

    // Validate monetary values before submitting to the API.
    if (
      !/^\d+(\.\d{1,2})?$/.test(priceValue) ||
      !Number.isFinite(ticketPrice) ||
      ticketPrice < 0 ||
      !Number.isSafeInteger(Math.round(ticketPrice * 100))
    ) {
      setActionError('Please enter a valid ticket price.')
      return
    }

    // Preserve timestamp precision when the existing date is unchanged.
    const date =
      editingEvent &&
      dateValue === toLocalDateTime(editingEvent.date)
        ? editingEvent.date
        : eventDate.toISOString()

    const eventDetails = {
      eventCode,
      name,
      venue,
      category,
      date,
      ticketPrice,
    }

    if (panel.type === 'edit') {
      // Seat inventory is managed through its dedicated endpoint.
      await runMutation(
        `/events/${panel.event._id}`,
        'PUT',
        eventDetails,
      )

      return
    }

    const seatsValue = String(
      formData.get('seatsAvailable') ?? '',
    )

    const seatsAvailable = Number(seatsValue)

    if (
      seatsValue === '' ||
      !Number.isSafeInteger(seatsAvailable) ||
      seatsAvailable < 0
    ) {
      setActionError(
        'Available seats must be a non-negative integer.',
      )
      return
    }

    await runMutation('/events', 'POST', {
      ...eventDetails,
      seatsAvailable,
    })
  }

  // Increase inventory without overwriting existing seat availability.
  async function handleAddSeats(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault()

    if (panel?.type !== 'seats' || !validAdditionalSeats) {
      return
    }

    await runMutation(
      `/events/${panel.event._id}/add-seats`,
      'POST',
      { seats: seatsToAdd },
    )
  }

  // Delete an event only after explicit administrator confirmation.
  async function handleDeleteEvent() {
    if (panel?.type !== 'delete') return

    await runMutation(
      `/events/${panel.event._id}`,
      'DELETE',
    )
  }

  return (
    <main className="min-h-screen bg-gray-50 px-5 py-8 lg:px-10">
      <section className="mx-auto max-w-7xl">

        {/* Administrative navigation */}
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <Link
            to="/"
            className="text-4xl font-black tracking-[-3px] text-[#141414]"
          >
            evently<span className="text-[#7024F8]">.</span>
          </Link>

          <div className="flex flex-wrap items-center gap-4">
            <span className="text-sm font-semibold text-gray-600">
              {user?.name}
            </span>

            <Link
              to="/"
              className="text-sm font-semibold text-[#7024F8] hover:underline"
            >
              Back to Events
            </Link>

            <button
              type="button"
              onClick={handleLogout}
              className={secondaryButtonClass}
            >
              Logout
            </button>
          </div>
        </div>

        {/* Dashboard introduction */}
        <div className="mb-8 flex flex-wrap items-center justify-between gap-5 rounded-3xl bg-gradient-to-r from-[#7024F8] to-[#42159A] p-8 text-white">
          <div>
            <p className="text-sm font-semibold uppercase tracking-widest text-purple-200">
              Admin Dashboard
            </p>

            <h1 className="mt-2 text-4xl font-bold">
              Manage Events
            </h1>

            <p className="mt-3 text-purple-100">
              Create, update and manage your upcoming events.
            </p>
          </div>

          <button
            type="button"
            disabled={isBusy}
            onClick={() => openPanel({ type: 'create' })}
            className="cursor-pointer rounded-xl bg-white px-6 py-3 font-semibold text-[#7024F8] hover:bg-purple-50 disabled:opacity-50"
          >
            + Create Event
          </button>
        </div>

        {/* Event management overview */}
        <div className="mb-8 grid gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-gray-200 bg-white p-6">
            <p className="text-sm font-semibold text-gray-500">
              Upcoming events
            </p>

            <p className="mt-3 text-3xl font-bold text-gray-900">
              {events.length}
            </p>
          </div>

          <div className="rounded-2xl border border-gray-200 bg-white p-6">
            <p className="text-sm font-semibold text-gray-500">
              Total available seats
            </p>

            <p className="mt-3 text-3xl font-bold text-[#7024F8]">
              {events.reduce(
                (total, event) => total + event.seatsAvailable,
                0,
              )}
            </p>
          </div>

          <div className="rounded-2xl border border-gray-200 bg-white p-6">
            <p className="text-sm font-semibold text-gray-500">
              Sold-out events
            </p>

            <p className="mt-3 text-3xl font-bold text-red-600">
              {
                events.filter(
                  (event) => event.seatsAvailable === 0,
                ).length
              }
            </p>
          </div>
        </div>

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

        {/* Shared event creation and editing form */}
        {(panel?.type === 'create' || panel?.type === 'edit') && (
          <form
            key={editingEvent?._id ?? 'create'}
            onSubmit={handleSaveEvent}
            className="mb-8 rounded-2xl border border-gray-200 bg-white p-6 shadow-sm"
          >
            <h2 className="mb-2 text-2xl font-bold text-gray-900">
              {editingEvent ? 'Edit Event' : 'Create New Event'}
            </h2>

            <p className="mb-6 text-sm text-gray-500">
              Enter the event information below.
            </p>

            <fieldset
              disabled={isSubmitting}
              className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3"
            >
              <label className="space-y-2 text-sm font-semibold text-gray-700">
                <span>Event code</span>

                <input
                  name="eventCode"
                  required
                  defaultValue={editingEvent?.eventCode ?? ''}
                  placeholder="EVT-001"
                  className={inputClass}
                />
              </label>

              <label className="space-y-2 text-sm font-semibold text-gray-700">
                <span>Event name</span>

                <input
                  name="name"
                  required
                  defaultValue={editingEvent?.name ?? ''}
                  placeholder="Enter event name"
                  className={inputClass}
                />
              </label>

              <label className="space-y-2 text-sm font-semibold text-gray-700">
                <span>Venue</span>

                <input
                  name="venue"
                  required
                  defaultValue={editingEvent?.venue ?? ''}
                  placeholder="Enter event venue"
                  className={inputClass}
                />
              </label>

              <label className="space-y-2 text-sm font-semibold text-gray-700">
                <span>Category</span>

                <select
                  name="category"
                  required
                  defaultValue={editingEvent?.category ?? 'concert'}
                  className={inputClass}
                >
                  {categories.map((category) => (
                    <option key={category} value={category}>
                      {category.charAt(0).toUpperCase() +
                        category.slice(1)}
                    </option>
                  ))}
                </select>
              </label>

              <label className="space-y-2 text-sm font-semibold text-gray-700">
                <span>Event date and time</span>

                <input
                  name="date"
                  type="datetime-local"
                  required
                  defaultValue={
                    editingEvent
                      ? toLocalDateTime(editingEvent.date)
                      : ''
                  }
                  className={inputClass}
                />
              </label>

              <label className="space-y-2 text-sm font-semibold text-gray-700">
                <span>Ticket price</span>

                <input
                  name="ticketPrice"
                  type="number"
                  min="0"
                  step="0.01"
                  required
                  defaultValue={editingEvent?.ticketPrice ?? 0}
                  className={inputClass}
                />
              </label>

              {!editingEvent && (
                <label className="space-y-2 text-sm font-semibold text-gray-700">
                  <span>Available seats</span>

                  <input
                    name="seatsAvailable"
                    type="number"
                    min="0"
                    step="1"
                    required
                    defaultValue={0}
                    className={inputClass}
                  />
                </label>
              )}
            </fieldset>

            <div className="mt-6 flex flex-wrap gap-3">
              <button
                type="submit"
                disabled={isBusy}
                className={primaryButtonClass}
              >
                {isSubmitting
                  ? 'Saving...'
                  : editingEvent
                    ? 'Save Changes'
                    : 'Save Event'}
              </button>

              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => openPanel(null)}
                className={secondaryButtonClass}
              >
                Cancel
              </button>
            </div>
          </form>
        )}

        {/* Dedicated seat inventory management */}
        {panel?.type === 'seats' && (
          <form
            onSubmit={handleAddSeats}
            className="mb-8 rounded-2xl border border-gray-200 bg-white p-6 shadow-sm"
          >
            <h2 className="text-2xl font-bold text-gray-900">
              Increase Seat Availability
            </h2>

            <p className="mb-5 mt-2 text-gray-500">
              Add more seats to {panel.event.name}.
            </p>

            <label className="block max-w-sm space-y-2 text-sm font-semibold text-gray-700">
              <span>Additional seats</span>

              <input
                type="number"
                min="1"
                step="1"
                required
                value={additionalSeats}
                disabled={isSubmitting}
                onChange={(event) =>
                  setAdditionalSeats(event.target.value)
                }
                className={inputClass}
              />
            </label>

            {validAdditionalSeats && (
              <p className="mt-4 text-sm font-semibold text-green-700">
                New seat capacity:{' '}
                {panel.event.seatsAvailable + seatsToAdd}
              </p>
            )}

            <div className="mt-6 flex flex-wrap gap-3">
              <button
                type="submit"
                disabled={!validAdditionalSeats || isBusy}
                className={primaryButtonClass}
              >
                {isSubmitting ? 'Saving...' : 'Save Seats'}
              </button>

              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => openPanel(null)}
                className={secondaryButtonClass}
              >
                Cancel
              </button>
            </div>
          </form>
        )}

        {/* Require confirmation before deleting an event. */}
        {panel?.type === 'delete' && (
          <section className="mb-8 rounded-2xl border border-red-200 bg-red-50 p-6">
            <h2 className="text-xl font-bold text-red-800">
              Confirm Event Deletion
            </h2>

            <p className="mt-3 text-red-700">
              Are you sure you want to delete {panel.event.name}?
              This action cannot be undone.
            </p>

            <div className="mt-6 flex flex-wrap gap-3">
              <button
                type="button"
                disabled={isBusy}
                onClick={handleDeleteEvent}
                className="cursor-pointer rounded-xl bg-red-600 px-5 py-3 font-semibold text-white hover:bg-red-700 disabled:opacity-50"
              >
                {isSubmitting ? 'Deleting...' : 'Confirm Delete'}
              </button>

              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => openPanel(null)}
                className={secondaryButtonClass}
              >
                Keep Event
              </button>
            </div>
          </section>
        )}

        {/* Current event inventory */}
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-2xl font-bold text-gray-900">
            Event Inventory
          </h2>

          <button
            type="button"
            disabled={isBusy}
            onClick={() =>
              setRefreshVersion((previous) => previous + 1)
            }
            className={secondaryButtonClass}
          >
            Refresh Events
          </button>
        </div>

        {isLoading && (
          <div
            role="status"
            className="mb-5 rounded-xl bg-white p-5 text-center text-gray-500"
          >
            Loading events...
          </div>
        )}

        {!isLoading && !loadError && events.length === 0 && (
          <div className="rounded-2xl border border-gray-200 bg-white p-12 text-center">
            <h3 className="text-xl font-bold text-gray-900">
              No upcoming events found
            </h3>

            <p className="mt-3 text-gray-500">
              Create your first event to start accepting bookings.
            </p>
          </div>
        )}

        <div className="grid gap-5 lg:grid-cols-2">
          {events.map((event) => (
            <article
              key={event._id}
              className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-[#7024F8]">
                    {event.category}
                  </p>

                  <h3 className="mt-2 text-xl font-bold text-gray-900">
                    {event.name}
                  </h3>

                  <p className="mt-1 text-sm text-gray-500">
                    {event.eventCode}
                  </p>
                </div>

                <span
                  className={`rounded-full px-3 py-2 text-xs font-semibold ${
                    event.seatsAvailable > 0
                      ? 'bg-green-100 text-green-700'
                      : 'bg-red-100 text-red-700'
                  }`}
                >
                  {event.seatsAvailable > 0
                    ? `${event.seatsAvailable} seats available`
                    : 'Sold out'}
                </span>
              </div>

              <div className="mt-5 space-y-3 text-sm text-gray-600">
                <p>{event.venue}</p>

                <p>
                  {new Date(event.date).toLocaleString('en-IN', {
                    dateStyle: 'medium',
                    timeStyle: 'short',
                  })}
                </p>

                <p className="text-lg font-bold text-[#7024F8]">
                  {currencyFormatter.format(event.ticketPrice)}
                </p>
              </div>

              <div className="mt-6 flex flex-wrap gap-3 border-t border-gray-100 pt-5">
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() =>
                    openPanel({ type: 'edit', event })
                  }
                  className="cursor-pointer rounded-lg bg-purple-50 px-4 py-2.5 text-sm font-semibold text-[#7024F8] hover:bg-purple-100 disabled:opacity-50"
                >
                  Edit Event
                </button>

                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() =>
                    openPanel({ type: 'seats', event })
                  }
                  className="cursor-pointer rounded-lg bg-green-50 px-4 py-2.5 text-sm font-semibold text-green-700 hover:bg-green-100 disabled:opacity-50"
                >
                  Add Seats
                </button>

                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() =>
                    openPanel({ type: 'delete', event })
                  }
                  className="cursor-pointer rounded-lg bg-red-50 px-4 py-2.5 text-sm font-semibold text-red-600 hover:bg-red-100 disabled:opacity-50"
                >
                  Delete Event
                </button>
              </div>
            </article>
          ))}
        </div>
      </section>
    </main>
  )
}

export default AdminDashboard