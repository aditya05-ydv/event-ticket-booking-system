import { Schema, model } from 'mongoose'

const eventSchema = new Schema(
  {
    eventCode: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    venue: {
      type: String,
      required: true,
      trim: true,
    },
    category: {
      type: String,
      enum: ['concert', 'conference', 'sports', 'theatre'],
      required: true,
    },
    date: {
      type: Date,
      required: true,
    },
    ticketPrice: {
      type: Number,
      required: true,
      min: 0,
    },
    seatsAvailable: {
      type: Number,
      required: true,
      min: 0,
      validate: {
        validator: Number.isSafeInteger,
        message: 'Available seats must be a whole number',
      },
    },
  },
  {
    timestamps: true,
  },
)

eventSchema.index({ date: 1 })
eventSchema.index({ category: 1, date: 1 })

export const Event = model('Event', eventSchema)