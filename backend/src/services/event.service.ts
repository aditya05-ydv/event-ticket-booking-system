import { Event } from '../models/Event.js'
import type {
  CreateEventInput,
  SearchEventInput,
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