import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'

import { useAuth } from '../auth/useAuth'
import { apiRequest } from '../services/api'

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
  const [searchParams] = useSearchParams()
  const [result, setResult] = useState<EventsResult | null>(null)

  // Forward only filters supported by the backend API.
  const filters = new URLSearchParams()

  for (const key of supportedFilters) {
    const value = searchParams.get(key)

    if (value) {
      filters.set(key, value)
    }
  }

  const query = filters.toString()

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
  }, [endpoint, token, requestKey])

  // Prevent outdated results from appearing after a filter change.
  const currentResult =
    result?.requestKey === requestKey ? result : null

  const isLoading = Boolean(token) && !currentResult
  const events = currentResult?.events ?? []
  const error = currentResult?.error ?? ''

  return (
    <section className="mx-auto max-w-7xl px-5 py-8 lg:px-10">

      {/* Dashboard introduction */}
      <div className="mb-8 rounded-3xl bg-gradient-to-r from-[#7024F8] to-[#42159A] px-8 py-12 text-white">
        <p className="mb-3 text-sm font-semibold uppercase tracking-widest text-purple-200">
          Discover. Book. Experience.
        </p>

        <h1 className="text-4xl font-bold md:text-5xl">
          Explore Events
        </h1>

        <p className="mt-4 max-w-xl text-purple-100">
          Discover exciting concerts, conferences, sports events,
          and theatre performances. Your next experience starts here.
        </p>
      </div>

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
                className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm transition-shadow hover:shadow-lg"
              >
                <div className="flex h-32 items-end bg-gradient-to-br from-purple-100 to-indigo-200 p-5">
                  <span
                    className={`rounded-full px-3 py-1 text-sm font-semibold capitalize ${categoryStyles[event.category]}`}
                  >
                    {event.category}
                  </span>
                </div>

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