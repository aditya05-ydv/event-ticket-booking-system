import { z } from 'zod'

export const eventCategories = [
  'concert',
  'conference',
  'sports',
  'theatre',
] as const

export const createEventSchema = z.object({
  eventCode: z.string().trim().min(1).max(100),

  name: z.string().trim().min(1).max(200),

  venue: z.string().trim().min(1).max(200),

  category: z.enum(eventCategories),

  date: z.string().datetime({ offset: true })
    .transform((value) => new Date(value)),

  ticketPrice: z.number().finite().nonnegative(),

  seatsAvailable: z.number().int().nonnegative()
    .max(Number.MAX_SAFE_INTEGER),
}).strict()

export type CreateEventInput = z.infer<typeof createEventSchema>