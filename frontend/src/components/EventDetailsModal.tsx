import { useEffect, useRef, useState } from 'react'

import { getEventImage } from '../data/eventImages'
import type { EventCategory } from '../data/eventImages'

interface EventDetails {
  _id: string
  eventCode: string
  name: string
  venue: string
  category: EventCategory
  date: string
  ticketPrice: number
  seatsAvailable: number
}

interface EventDetailsModalProps {
  event: EventDetails
  onClose: () => void
  onBook: () => void
}

const currencyFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
})

function EventDetailsModal({
  event,
  onClose,
  onBook,
}: EventDetailsModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)

  const [currentTime, setCurrentTime] = useState(() => Date.now())

  const eventDate = new Date(event.date)
  const eventStartTime = eventDate.getTime()

  const hasStarted = eventStartTime <= currentTime
  const isSoldOut = event.seatsAvailable <= 0

  // Open an accessible native modal and restore focus on dismissal.
  useEffect(() => {
    const dialog = dialogRef.current

    dialog?.showModal()

    return () => {
      if (dialog?.open) {
        dialog.close()
      }
    }
  }, [])

  // Update booking eligibility when the event starts.
  useEffect(() => {
    const remainingTime = eventStartTime - Date.now()

    if (remainingTime <= 0) return

    const timer = window.setTimeout(
      () => setCurrentTime(Date.now()),
      Math.min(remainingTime, 2147483647),
    )

    return () => window.clearTimeout(timer)
  }, [eventStartTime, currentTime])

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="event-details-title"
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
      className="fixed inset-0 m-auto max-h-[90dvh] w-[94%] max-w-4xl overflow-y-auto rounded-3xl bg-white p-0 shadow-2xl backdrop:bg-black/60 backdrop:backdrop-blur-sm"
    >
      {/* Expanded event poster */}
      <div className="relative h-64 overflow-hidden bg-[#241639] sm:h-80">
        <img
          src={getEventImage(event.category, event._id)}
          alt={`${event.category} illustration`}
          className="h-full w-full object-cover"
          onError={(error) => {
            error.currentTarget.style.display = 'none'
          }}
        />

        <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-transparent" />

        <button
          type="button"
          aria-label="Close event details"
          onClick={onClose}
          className="absolute right-4 top-4 flex h-10 w-10 cursor-pointer items-center justify-center rounded-full bg-white text-2xl text-gray-800 shadow-lg hover:bg-gray-100"
        >
          ×
        </button>

        <div className="absolute inset-x-0 bottom-0 p-6 text-white">
          <span className="rounded-full bg-white/20 px-4 py-2 text-xs font-semibold uppercase tracking-widest backdrop-blur-md">
            {event.category}
          </span>

          <h2
            id="event-details-title"
            className="mt-4 text-3xl font-black sm:text-4xl"
          >
            {event.name}
          </h2>
        </div>
      </div>

      {/* Event information */}
      <div className="space-y-7 p-6 sm:p-8">
        <div className="grid gap-5 rounded-2xl bg-gray-50 p-5 sm:grid-cols-2">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
              Event date
            </p>

            <p className="mt-2 font-semibold text-gray-900">
              {eventDate.toLocaleDateString('en-IN', {
                weekday: 'long',
                day: 'numeric',
                month: 'long',
                year: 'numeric',
              })}
            </p>
          </div>

          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
              Start time
            </p>

            <p className="mt-2 font-semibold text-gray-900">
              {eventDate.toLocaleTimeString('en-IN', {
                hour: 'numeric',
                minute: '2-digit',
              })}
            </p>
          </div>

          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
              Venue
            </p>

            <p className="mt-2 font-semibold text-gray-900">
              {event.venue}
            </p>
          </div>

          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
              Availability
            </p>

            <p
              className={`mt-2 font-semibold ${
                isSoldOut || hasStarted
                  ? 'text-red-600'
                  : 'text-green-700'
              }`}
            >
              {hasStarted
                ? 'Event started'
                : isSoldOut
                  ? 'Sold out'
                  : `${event.seatsAvailable} seats available`}
            </p>
          </div>
        </div>

        <section>
          <h3 className="text-2xl font-bold text-gray-900">
            About the event
          </h3>

          <p className="mt-3 leading-relaxed text-gray-600">
            Discover {event.name}, an event in the{' '}
            {event.category} category, taking place at{' '}
            {event.venue}.
          </p>

          <p className="mt-3 text-sm text-gray-500">
            Event reference: {event.eventCode}
          </p>
        </section>

        <section className="border-t border-gray-200 pt-6">
          <h3 className="text-xl font-bold text-gray-900">
            Things to know
          </h3>

          <ul className="mt-4 list-disc space-y-3 pl-5 text-sm leading-relaxed text-gray-600">
            <li>Tickets are subject to seat availability.</li>
            <li>Bookings must be completed before the event starts.</li>
            <li>You can cancel your booking before the event begins.</li>
            <li>Confirmed tickets appear in your My Bookings section.</li>
          </ul>
        </section>

        {/* Booking summary */}
        <div className="flex flex-wrap items-center justify-between gap-5 rounded-2xl border border-purple-100 bg-purple-50 p-5">
          <div>
            <p className="text-sm text-gray-500">
              Price per ticket
            </p>

            <p className="mt-1 text-3xl font-black text-[#7024F8]">
              {currencyFormatter.format(event.ticketPrice)}
            </p>
          </div>

          <button
            type="button"
            disabled={isSoldOut || hasStarted}
            onClick={() => {
              if (eventStartTime <= Date.now()) {
                setCurrentTime(Date.now())
                return
              }

              onBook()
            }}
            className="cursor-pointer rounded-xl bg-[#7024F8] px-8 py-4 font-bold text-white transition-colors hover:bg-[#591BC7] disabled:cursor-not-allowed disabled:bg-gray-400"
          >
            {hasStarted
              ? 'Event Started'
              : isSoldOut
                ? 'Sold Out'
                : 'Book Tickets'}
          </button>
        </div>
      </div>
    </dialog>
  )
}

export default EventDetailsModal