import { z } from 'zod'

// Accept only positive, safe integer ticket quantities.
// Reject unexpected fields to prevent client-side price or ownership manipulation.
export const bookEventSchema = z
  .object({
    tickets: z.number().int().positive().max(Number.MAX_SAFE_INTEGER),
  })
  .strict()

// Validate booking IDs before passing them to MongoDB queries.
export const bookingIdSchema = z
  .string()
  .regex(/^[a-fA-F0-9]{24}$/, 'Invalid booking ID')

export type BookEventInput = z.infer<typeof bookEventSchema>