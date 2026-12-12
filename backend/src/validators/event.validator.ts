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

const priceFilter = z.string()
  .trim()
  .regex(/^\d+(\.\d+)?$/)
  .transform(Number)
  .pipe(z.number().finite().nonnegative())

const dateFilter = z.string()
  .datetime({ offset: true })
  .transform((value) => new Date(value))

export const searchEventSchema = z.object({
  name: z.string().trim().min(1).max(200).optional(),

  venue: z.string().trim().min(1).max(200).optional(),

  category: z.enum(eventCategories).optional(),

  minPrice: priceFilter.optional(),

  maxPrice: priceFilter.optional(),

  startDate: dateFilter.optional(),

  endDate: dateFilter.optional(),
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

export type SearchEventInput = z.infer<typeof searchEventSchema>