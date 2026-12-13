import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router-dom'

import { useAuth } from '../auth/useAuth'
import { apiRequest } from '../services/api'
import TicketBooking from '../components/TicketBooking'
import FeaturedCarousel from '../components/FeaturedCarousel'
import CategoryCards from '../components/CategoryCards'
import FeaturedEvents from '../components/FeaturedEvents'
import EventDetailsModal from '../components/EventDetailsModal'
import { getEventImage } from '../data/eventImages'


interface Event {
  _id: string
  eventCode: string
  name: string
  venue: string
  category: 'concert' | 'conference' | 'sports' | 'theatre'
  date: string
  ticketPrice: number
  seatsAvailable: number
}

interface EventsResponse {
  events: Event[]
}

interface EventsResult {
  requestKey: string
  events: Event[]
  error: string
}

const supportedFilters = [
  'name',
  'venue',
  'category',
  'minPrice',
  'maxPrice',
  'startDate',
  'endDate',
]

const categoryStyles: Record<Event['category'], string> = {
  concert: 'bg-purple-100 text-purple-700',
  conference: 'bg-blue-100 text-blue-700',
  sports: 'bg-green-100 text-green-700',
  theatre: 'bg-orange-100 text-orange-700',
}

function EventsDashboard() {
  const { token } = useAuth()
  const [searchParams, setSearchParams] = useSearchParams()
const [filterError, setFilterError] = useState('')
  const [result, setResult] = useState<EventsResult | null>(null)
  const [refreshVersion, setRefreshVersion] = useState(0)
  // Track the event selected for viewing its details.
const [selectedEventId, setSelectedEventId] = useState<string | null>(null)

// Retrieve updated seat availability after a successful booking.
function refreshEvents() {
  setRefreshVersion((previous) => previous + 1)
}

  // Forward only filters supported by the backend API.
  const filters = new URLSearchParams()

  for (const key of supportedFilters) {
    const value = searchParams.get(key)

    if (value) {
      filters.set(key, value)
    }
  }

  const query = filters.toString()

  // Convert API timestamps into local calendar dates for date inputs.
function getDateInputValue(key: string) {
  const value = searchParams.get(key)

  if (!value) return ''

  const date = new Date(value)

  if (Number.isNaN(date.getTime())) return ''

  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')

  return `${year}-${month}-${day}`
}

// Validate and apply advanced filters while preserving name and category.
function handleApplyFilters(event: FormEvent<HTMLFormElement>) {
  event.preventDefault()
  setFilterError('')

  const formData = new FormData(event.currentTarget)

  const venue = String(formData.get('venue') ?? '').trim()
  const minPrice = String(formData.get('minPrice') ?? '')
  const maxPrice = String(formData.get('maxPrice') ?? '')
  const startDate = String(formData.get('startDate') ?? '')
  const endDate = String(formData.get('endDate') ?? '')

  // Reject invalid price ranges before making an API request.
  if (
    minPrice !== '' &&
    maxPrice !== '' &&
    Number(minPrice) > Number(maxPrice)
  ) {
    setFilterError('Minimum price cannot exceed maximum price.')
    return
  }

  // Reject reversed date ranges.
  if (startDate && endDate && startDate > endDate) {
    setFilterError('Start date cannot be after end date.')
    return
  }

  const nextParams = new URLSearchParams()

  const name = searchParams.get('name')
  const category = searchParams.get('category')

  if (name) nextParams.set('name', name)
  if (venue) nextParams.set('venue', venue)
  if (category) nextParams.set('category', category)

  if (minPrice !== '') nextParams.set('minPrice', minPrice)
  if (maxPrice !== '') nextParams.set('maxPrice', maxPrice)

  // Include the complete selected date range in local time.
  if (startDate) {
    nextParams.set(
      'startDate',
      new Date(`${startDate}T00:00:00`).toISOString(),
    )
  }

  if (endDate) {
    nextParams.set(
      'endDate',
      new Date(`${endDate}T23:59:59.999`).toISOString(),
    )
  }

  setSearchParams(nextParams)
}

// Reset all search filters and retrieve upcoming events.
function handleClearFilters() {
  setFilterError('')
  setSearchParams({})
}
  const endpoint = query
    ? `/events/search?${query}`
    : '/events'

  const requestKey = `${token}:${endpoint}`

  useEffect(() => {
    if (!token) return

    const controller = new AbortController()

    // Cancel outdated requests when filters or authentication change.
    apiRequest<EventsResponse>(endpoint, {
      token,
      signal: controller.signal,
    })
      .then((response) => {
        if (controller.signal.aborted) return

        setResult({
          requestKey,
          events: response.events,
          error: '',
        })
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return

        setResult({
          requestKey,
          events: [],
          error:
            error instanceof Error
              ? error.message
              : 'Unable to load events. Please try again.',
        })
      })

    return () => controller.abort()
  }, [endpoint, token, requestKey, refreshVersion])

  // Prevent outdated results from appearing after a filter change.
  const currentResult =
    result?.requestKey === requestKey ? result : null

  const isLoading = Boolean(token) && !currentResult
const events = currentResult?.events ?? []
const error = currentResult?.error ?? ''

// Retrieve the selected event using its current data.
const selectedEvent = events.find(
  (event) => event._id === selectedEventId,
)

return (
  <section className="mx-auto max-w-7xl px-5 py-8 lg:px-10">

      {/* Dashboard introduction */}
      {/* Featured promotional carousel */}
<FeaturedCarousel />

{/* Show category discovery only on the All Events homepage. */}
{!searchParams.get('category') && (
  <>
    <h1 className="mb-6 text-3xl font-bold tracking-tight text-gray-900">
      Explore Events
    </h1>

    <CategoryCards />
  </>
)}
{/* Category-based event discovery */}


{/* Highlight upcoming events matching the active filters. */}
<FeaturedEvents
  events={events}
  category={searchParams.get('category') ?? undefined}
  showPromotions={!token}
  onEventSelect={setSelectedEventId}
/>

{/* Display details for the selected event. */}
{selectedEvent && (
  <EventDetailsModal
    event={selectedEvent}
    onClose={() => setSelectedEventId(null)}
    onBook={() => {
      setSelectedEventId(null)

      document
        .getElementById(`event-${selectedEvent._id}`)
        ?.scrollIntoView({
          behavior: 'smooth',
          block: 'center',
        })
    }}
  />
)}
{/* Display details for the selected event. */}
{selectedEvent && (
  <EventDetailsModal
    event={selectedEvent}
    onClose={() => setSelectedEventId(null)}
    onBook={() => {
      setSelectedEventId(null)

      document
        .getElementById(`event-${selectedEvent._id}`)
        ?.scrollIntoView({
          behavior: 'smooth',
          block: 'center',
        })
    }}
  />
)}
      {/* Event APIs require an authenticated session. */}
      {!token ? (
        <div className="rounded-2xl border border-gray-200 bg-white p-12 text-center">
          <h2 className="text-2xl font-bold text-gray-900">
            Find your next experience
          </h2>

          <p className="mt-3 text-gray-500">
            Sign in to discover upcoming events and book your tickets.
          </p>

          <Link
            to="/login"
            className="mt-6 inline-block rounded-full bg-[#7024F8] px-7 py-3 font-semibold text-white transition-colors hover:bg-[#591BC7]"
          >
            Sign in to explore events
          </Link>
        </div>
      ) : (
        <>
        
        {/* Advanced event search filters */}
<form
  key={query}
  onSubmit={handleApplyFilters}
  className="mb-8 rounded-2xl border border-gray-200 bg-white p-6 shadow-sm"
>
  <div className="mb-5">
    <h2 className="text-xl font-bold text-gray-900">
      Filter Events
    </h2>

    <p className="mt-1 text-sm text-gray-500">
      Find events that match your location, budget and schedule.
    </p>
  </div>

  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
    <label className="flex flex-col gap-2 text-sm font-semibold text-gray-700">
      Venue

      <input
        name="venue"
        type="text"
        defaultValue={searchParams.get('venue') ?? ''}
        placeholder="Enter venue"
        className="min-w-0 rounded-xl border border-gray-300 px-3 py-3 font-normal outline-none focus:border-[#7024F8]"
      />
    </label>

    <label className="flex flex-col gap-2 text-sm font-semibold text-gray-700">
      Minimum price

      <input
        name="minPrice"
        type="number"
        min="0"
        step="0.01"
        defaultValue={searchParams.get('minPrice') ?? ''}
        placeholder="₹ 0"
        className="min-w-0 rounded-xl border border-gray-300 px-3 py-3 font-normal outline-none focus:border-[#7024F8]"
      />
    </label>

    <label className="flex flex-col gap-2 text-sm font-semibold text-gray-700">
      Maximum price

      <input
        name="maxPrice"
        type="number"
        min="0"
        step="0.01"
        defaultValue={searchParams.get('maxPrice') ?? ''}
        placeholder="Any price"
        className="min-w-0 rounded-xl border border-gray-300 px-3 py-3 font-normal outline-none focus:border-[#7024F8]"
      />
    </label>

    <label className="flex flex-col gap-2 text-sm font-semibold text-gray-700">
      Start date

      <input
        name="startDate"
        type="date"
        defaultValue={getDateInputValue('startDate')}
        className="min-w-0 rounded-xl border border-gray-300 px-3 py-3 font-normal outline-none focus:border-[#7024F8]"
      />
    </label>

    <label className="flex flex-col gap-2 text-sm font-semibold text-gray-700">
      End date

      <input
        name="endDate"
        type="date"
        defaultValue={getDateInputValue('endDate')}
        className="min-w-0 rounded-xl border border-gray-300 px-3 py-3 font-normal outline-none focus:border-[#7024F8]"
      />
    </label>
  </div>

  {filterError && (
    <p
      role="alert"
      className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700"
    >
      {filterError}
    </p>
  )}

  <div className="mt-6 flex flex-wrap items-center gap-3">
    <button
      type="submit"
      className="cursor-pointer rounded-full bg-[#7024F8] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#591BC7]"
    >
      Apply Filters
    </button>

    <button
      type="reset"
      onClick={handleClearFilters}
      className="cursor-pointer rounded-full border border-gray-300 px-6 py-3 text-sm font-semibold text-gray-700 transition-colors hover:bg-gray-100"
    >
      Clear Filters
    </button>
  </div>
</form>
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-2xl font-bold text-gray-900">
              {query ? 'Search Results' : 'Upcoming Events'}
            </h2>

            {!isLoading && !error && (
              <p className="text-sm text-gray-500">
                {events.length} {events.length === 1 ? 'event' : 'events'} available
              </p>
            )}
          </div>

          {isLoading && (
            <div
              role="status"
              className="rounded-2xl bg-white p-10 text-center text-gray-500"
            >
              Loading events...
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 p-5 text-red-700"
            >
              {error}
            </div>
          )}

          {!isLoading && !error && events.length === 0 && (
            <div className="rounded-2xl border border-gray-200 bg-white p-12 text-center">
              <h3 className="text-xl font-semibold text-gray-900">
                No events found
              </h3>

              <p className="mt-2 text-gray-500">
                Try changing your search or check back later.
              </p>

              {query && (
                <Link
                  to="/"
                  className="mt-4 inline-block font-semibold text-[#7024F8]"
                >
                  Clear search
                </Link>
              )}
            </div>
          )}

          {/* Render upcoming events returned by the API. */}
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {events.map((event) => (
              <article
  key={event._id}
  id={`event-${event._id}`}
  className="scroll-mt-40 overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm transition-shadow hover:shadow-lg"
>
              {/* Clickable event poster that opens the details modal. */}
<button
  type="button"
  onClick={() => setSelectedEventId(event._id)}
  aria-label={`View details for ${event.name}`}
  className="group relative block aspect-[3/4] w-full cursor-pointer overflow-hidden bg-gradient-to-br from-purple-100 to-indigo-200 text-left"
>
  <img
    src={getEventImage(event.category, event._id)}
    alt={`${event.category} illustration`}
    loading="lazy"
    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
    onError={(error) => {
      error.currentTarget.style.display = 'none'
    }}
  />

  <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent" />

  <span
    className={`absolute left-4 top-4 rounded-full px-3 py-1 text-sm font-semibold capitalize ${categoryStyles[event.category]}`}
  >
    {event.category}
  </span>

  <span className="absolute inset-x-0 bottom-0 bg-black/70 px-4 py-3 text-center text-sm font-semibold text-white transition-colors group-hover:bg-[#7024F8]">
    View Details →
  </span>
</button>  

                <div className="space-y-4 p-5">
                  <div>
                    <h3 className="text-xl font-bold text-gray-900">
                      {event.name}
                    </h3>

                    <p className="mt-1 text-sm text-gray-500">
                      {event.eventCode}
                    </p>
                  </div>

                  <p className="text-sm text-gray-600">
                    {event.venue}
                  </p>

                  <time
                    dateTime={event.date}
                    className="block text-sm font-medium text-gray-600"
                  >
                    {new Date(event.date).toLocaleString('en-IN', {
                      dateStyle: 'medium',
                      timeStyle: 'short',
                    })}
                  </time>

                  <div className="flex items-center justify-between border-t border-gray-100 pt-4">
                    <div>
                      <p className="text-xs text-gray-500">
                        Price per ticket
                      </p>

                      <p className="text-xl font-bold text-[#7024F8]">
                        {new Intl.NumberFormat('en-IN', {
                          style: 'currency',
                          currency: 'INR',
                        }).format(event.ticketPrice)}
                      </p>
                    </div>

                    <span
                      className={`rounded-full px-3 py-1 text-xs font-semibold ${
                        event.seatsAvailable > 0
                          ? 'bg-green-50 text-green-700'
                          : 'bg-red-50 text-red-700'
                      }`}
                    >
                      {event.seatsAvailable > 0
                        ? `${event.seatsAvailable} seats left`
                                               : 'Sold out'}
                    </span>
                  </div>

                  {/* Allow users to book tickets for this event. */}
                  <TicketBooking
                    eventId={event._id}
                    eventName={event.name}
                    ticketPrice={event.ticketPrice}
                    seatsAvailable={event.seatsAvailable}
                    eventDate={event.date}
                    onBooked={refreshEvents}
                  />
                </div>
              </article>
            ))}
          </div>
        </>
      )}
    </section>
  )
}

export default EventsDashboard