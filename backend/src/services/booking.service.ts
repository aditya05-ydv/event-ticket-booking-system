import {
  toPaise,
  fromPaise,
  isValidMoneyAmount,
} from '../utils/money.js'
import mongoose from 'mongoose'
import { Booking } from '../models/Booking.js'
import { Event } from '../models/Event.js'
import type { BookEventInput } from '../validators/booking.validator.js'

export class BookingPriceError extends Error {
  constructor() {
    super('Booking price exceeds supported limits or precision')
    this.name = 'BookingPriceError'
  }
}

// Calculate monetary values in integer paise to avoid floating-point errors.
// Calculate booking totals using integer paise to avoid floating-point errors.
function calculateTotalPrice(
  ticketPrice: number,
  tickets: number,
): number {
  // Validate ticket prices using the shared monetary rules.
  if (!isValidMoneyAmount(ticketPrice)) {
    throw new BookingPriceError()
  }

  // Perform calculations in integer paise to avoid floating-point errors.
  const totalInPaise = toPaise(ticketPrice) * tickets

  // Prevent monetary overflow before persisting the booking.
  if (!Number.isSafeInteger(totalInPaise)) {
    throw new BookingPriceError()
  }

  const totalPrice = fromPaise(totalInPaise)

  // Ensure currency conversion preserves the original monetary value.
  if (toPaise(totalPrice) !== totalInPaise) {
    throw new BookingPriceError()
  }

  return totalPrice
}

export async function bookEvent(
  userId: string,
  eventId: string,
  input: BookEventInput,
) {
  // Ensure the booking collection and its indexes exist before the transaction.
  await Booking.init()

  // Both inventory deduction and booking creation must succeed together.
  // Mongoose handles transaction cleanup and retryable transaction conflicts.
  return mongoose.connection.transaction(async (session) => {
    const now = new Date()

    // Check availability and deduct seats in one atomic operation.
    // This prevents competing requests from overselling the same seats.
    const event = await Event.findOneAndUpdate(
      {
        _id: eventId,
        date: { $gt: now },
        seatsAvailable: { $gte: input.tickets },
      },
      {
        $inc: {
          seatsAvailable: -input.tickets,
        },
      },
      {
        session,
        returnDocument: 'before',
      },
    ).exec()

    // Determine why the booking failed without modifying inventory.
    if (!event) {
      const existingEvent = await Event.findById(eventId)
        .session(session)
        .lean()
        .exec()

      if (!existingEvent) {
        return { status: 'not_found' } as const
      }

      if (existingEvent.date <= now) {
        return { status: 'event_started' } as const
      }

      return { status: 'insufficient_seats' } as const
    }

    // Use the event price captured during the atomic inventory update.
    // Any calculation or persistence failure aborts the entire transaction.
    const totalPrice = calculateTotalPrice(
      event.ticketPrice,
      input.tickets,
    )

    const booking = new Booking({
      user: userId,
      event: event._id,
      tickets: input.tickets,
      ticketPriceAtBooking: event.ticketPrice,
      totalPrice,
      status: 'confirmed',
    })

    // Use the same session so failed booking creation restores deducted seats.
    await booking.save({ session })

    return {
      status: 'success',
      booking,
    } as const
  })
}

export async function getUserBookings(userId: string) {
  // Filter by authenticated user ID to prevent unauthorized access
  // to other users' booking records.
  return Booking.find({ user: userId })
    .populate({
      path: 'event',
      select: 'eventCode name venue category date',
    })
    // Use the booking ID as a tie-breaker for deterministic ordering.
    .sort({ createdAt: -1, _id: -1 })
    // Return plain objects because booking history is read-only.
    .lean()
    .exec()
}
export async function cancelBooking(
  userId: string,
  bookingId: string,
) {
  // Booking cancellation and seat restoration must commit together.
  return mongoose.connection.transaction(async (session) => {
    const now = new Date()

    // Enforce ownership at the database query level.
    const booking = await Booking.findOne({
      _id: bookingId,
      user: userId,
    })
      .session(session)
      .exec()

    if (!booking) {
      return { status: 'not_found' } as const
    }

    // Prevent repeated cancellation of the same booking.
    if (booking.status === 'cancelled') {
      return { status: 'already_cancelled' } as const
    }

    // Atomically restore seats only if the event has not started
    // and the resulting inventory remains within safe integer limits.
    const event = await Event.findOneAndUpdate(
      {
        _id: booking.event,
        date: { $gt: now },
        seatsAvailable: {
          $lte: Number.MAX_SAFE_INTEGER - booking.tickets,
        },
      },
      {
        $inc: {
          seatsAvailable: booking.tickets,
        },
      },
      {
        session,
        returnDocument: 'after',
      },
    ).exec()

    if (!event) {
      const existingEvent = await Event.findById(booking.event)
        .session(session)
        .lean()
        .exec()

      if (!existingEvent) {
        return { status: 'event_not_found' } as const
      }

      if (existingEvent.date <= now) {
        return { status: 'event_started' } as const
      }

      return { status: 'inventory_overflow' } as const
    }

    // Only confirmed bookings can transition to cancelled.
    // Concurrent transaction conflicts are retried by Mongoose.
    const cancelledBooking = await Booking.findOneAndUpdate(
      {
        _id: bookingId,
        user: userId,
        status: 'confirmed',
      },
      {
        $set: {
          status: 'cancelled',
          cancelledAt: now,
        },
      },
      {
        session,
        returnDocument: 'after',
        runValidators: true,
      },
    ).exec()

    // Throwing here aborts the transaction and reverses seat restoration.
    if (!cancelledBooking) {
      throw new Error(
        'Booking state changed during cancellation',
      )
    }

    return {
      status: 'success',
      booking: cancelledBooking,
    } as const
  })
}