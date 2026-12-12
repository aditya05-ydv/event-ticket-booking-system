import { Schema, model } from 'mongoose'

const bookingSchema = new Schema(
  {
    // Reference the authenticated user who owns the booking.
    user: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },

    event: {
      type: Schema.Types.ObjectId,
      ref: 'Event',
      required: true,
    },

    tickets: {
      type: Number,
      required: true,
      min: 1,
      validate: {
        validator: Number.isSafeInteger,
        message: 'Ticket quantity must be a positive safe integer',
      },
    },

    // Preserve the original ticket price even if the event price changes.
    ticketPriceAtBooking: {
      type: Number,
      required: true,
      min: 0,
    },

    // Store the server-calculated total instead of trusting client input.
    totalPrice: {
      type: Number,
      required: true,
      min: 0,
    },

    // Retain cancelled bookings for history instead of deleting records.
    status: {
      type: String,
      enum: ['confirmed', 'cancelled'],
      default: 'confirmed',
      required: true,
    },

    cancelledAt: {
      type: Date,
      default: null,
    },
  },
  {
    // Automatically maintain booking creation and modification timestamps.
    timestamps: true,
  },
)

// Optimize personal booking history queries in reverse chronological order.
bookingSchema.index({ user: 1, createdAt: -1 })

// Support event-level booking lookups and cancellation management.
bookingSchema.index({ event: 1, status: 1 })

export const Booking = model('Booking', bookingSchema)