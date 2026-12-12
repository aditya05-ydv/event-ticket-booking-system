import { z } from 'zod'

export const eventCategories = [
  'concert',
  'conference',
  'sports',
  'theatre',
] as const

const eventText = z.string().trim().min(1).max(200)

const eventDate = z.string()
  .datetime({ offset: true })
  .transform((value) => new Date(value))

const ticketPrice = z.number().finite().nonnegative()

const priceFilter = z.string()
  .trim()
  .regex(/^\d+(\.\d+)?$/)
  .transform(Number)
  .pipe(ticketPrice)

export const createEventSchema = z.object({
  eventCode: z.string().trim().min(1).max(100),
  name: eventText,
  venue: eventText,
  category: z.enum(eventCategories),
  date: eventDate,
  ticketPrice,
  seatsAvailable: z.number().int().nonnegative()
    .max(Number.MAX_SAFE_INTEGER),
}).strict()

export const searchEventSchema = z.object({
  name: eventText.optional(),
  venue: eventText.optional(),
  category: z.enum(eventCategories).optional(),
  minPrice: priceFilter.optional(),
  maxPrice: priceFilter.optional(),
  startDate: eventDate.optional(),
  endDate: eventDate.optional(),
}).strict().superRefine((data, ctx) => {
  if (
    data.minPrice !== undefined &&
    data.maxPrice !== undefined &&
    data.minPrice > data.maxPrice
  ) {
    ctx.addIssue({
      code: 'custom',
      path: ['maxPrice'],
      message: 'Maximum price must be greater than or equal to minimum price',
    })
  }

  if (
    data.startDate &&
    data.endDate &&
    data.startDate > data.endDate
  ) {
    ctx.addIssue({
      code: 'custom',
      path: ['endDate'],
      message: 'End date must not be before start date',
    })
  }
})

export type CreateEventInput = z.infer<typeof createEventSchema>
export type SearchEventInput = z.infer<typeof searchEventSchema>