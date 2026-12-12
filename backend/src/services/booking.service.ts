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
function calculateTotalPrice(
  ticketPrice: number,
  tickets: number,
): number {
  const priceInPaise = Math.round(ticketPrice * 100)
  const totalInPaise = priceInPaise * tickets

  // Reject unsupported precision and unsafe monetary calculations.
  if (
    !Number.isSafeInteger(priceInPaise) ||
    priceInPaise < 0 ||
    priceInPaise / 100 !== ticketPrice ||
    !Number.isSafeInteger(totalInPaise)
  ) {
    throw new BookingPriceError()
  }

  const totalPrice = totalInPaise / 100

  if (Math.round(totalPrice * 100) !== totalInPaise) {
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