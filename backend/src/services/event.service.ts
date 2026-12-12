import mongoose from 'mongoose'
import { Booking } from '../models/Booking.js'
import { Event } from '../models/Event.js'
import type {
  CreateEventInput,
  SearchEventInput,
    UpdateEventInput,
} from '../validators/event.validator.js'

export async function createEvent(input: CreateEventInput) {
  await Event.init()

  return Event.create(input)
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

export async function findUpcomingEvents(
  filters: SearchEventInput = {},
) {
  const query = {
    date: {
      $gt: new Date(),
      ...(filters.startDate && { $gte: filters.startDate }),
      ...(filters.endDate && { $lte: filters.endDate }),
    },

    ...(filters.name && {
      name: new RegExp(escapeRegex(filters.name), 'i'),
    }),

    ...(filters.venue && {
      venue: new RegExp(escapeRegex(filters.venue), 'i'),
    }),

    ...(filters.category && {
      category: filters.category,
    }),

    ...((
      filters.minPrice !== undefined ||
      filters.maxPrice !== undefined
    ) && {
      ticketPrice: {
        ...(filters.minPrice !== undefined && {
          $gte: filters.minPrice,
        }),
        ...(filters.maxPrice !== undefined && {
          $lte: filters.maxPrice,
        }),
      },
    }),
  }

  return Event.find(query)
    .sort({ date: 1, _id: 1 })
    .lean()
    .exec()
}
export async function updateEvent(
  eventId: string,
  input: UpdateEventInput,
) {
  await Event.init()

  return Event.findByIdAndUpdate(
    eventId,
    { $set: input },
    {
      returnDocument: 'after',
      runValidators: true,
    },
  ).lean().exec()
}

// Represent a business conflict separately from unexpected database errors.
export class EventHasBookingsError extends Error {
  constructor() {
    super('Cannot delete an event with existing booking records')
    this.name = 'EventHasBookingsError'
  }
}

export async function deleteEvent(eventId: string) {
  await Booking.init()

  // Protect event deletion and booking integrity within one transaction.
  return mongoose.connection.transaction(async (session) => {
    // Modify the event first so competing booking operations
    // encounter a transaction conflict instead of creating orphaned records.
    const event = await Event.findByIdAndDelete(eventId, {
      session,
    })
      .lean()
      .exec()

    if (!event) {
      return null
    }

    // Check all booking records, including cancelled bookings,
    // because historical records still depend on event information.
    const existingBooking = await Booking.exists({
      event: event._id,
    })
      .session(session)
      .exec()

    // Throwing aborts the transaction and restores the deleted event.
    if (existingBooking) {
      throw new EventHasBookingsError()
    }

    return event
  })
}

export async function addEventSeats(
  eventId: string,
  seats: number,
) {
  const event = await Event.findOneAndUpdate(
    {
      _id: eventId,
      seatsAvailable: {
        $lte: Number.MAX_SAFE_INTEGER - seats,
      },
    },
    {
      $inc: { seatsAvailable: seats },
    },
    { returnDocument: 'after' },
  ).lean().exec()

  if (event) {
    return { status: 'success', event } as const
  }

  const exists = await Event.exists({ _id: eventId })

  return {
    status: exists ? 'overflow' : 'not_found',
  } as const
}
