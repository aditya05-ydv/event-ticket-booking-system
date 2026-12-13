
import { EventHasBookingsError } from '../services/event.service.js'
import { bookEventSchema } from '../validators/booking.validator.js'
import { bookEvent, BookingPriceError } from '../services/booking.service.js'
import { Router } from 'express'
import {
  authenticate,
  requireAdmin,
} from '../middleware/auth.middleware.js'
import {
  createEventSchema,
  searchEventSchema,
    eventIdSchema,
  updateEventSchema,
  addSeatsSchema,
} from '../validators/event.validator.js'
import {
  createEvent,
  findUpcomingEvents,
    updateEvent,
  deleteEvent,
  addEventSeats,
} from '../services/event.service.js'
import { isDuplicateKeyError } from '../utils/database-errors.js'

const router = Router()

router.use(authenticate)

router.post('/', requireAdmin, async (req, res, next) => {
  try {
    const result = createEventSchema.safeParse(req.body)

    if (!result.success) {
      res.status(400).json({
        message: 'Invalid event data',
        errors: result.error.issues.map((issue) => ({
          field: issue.path.join('.'),
          message: issue.message,
        })),
      })
      return
    }

    const event = await createEvent(result.data)

    res.status(201).json({
      message: 'Event created successfully',
      event,
    })
  } catch (error) {
    if (isDuplicateKeyError(error)) {
      res.status(409).json({
        message: 'Event code already exists',
      })
      return
    }

    next(error)
  }
})

router.get('/', async (_req, res, next) => {
  try {
    const events = await findUpcomingEvents()

    res.status(200).json({ events })
  } catch (error) {
    next(error)
  }
})

router.get('/search', async (req, res, next) => {
  try {
    const result = searchEventSchema.safeParse(req.query)

    if (!result.success) {
      res.status(400).json({
        message: 'Invalid search filters',
        errors: result.error.issues.map((issue) => ({
          field: issue.path.join('.'),
          message: issue.message,
        })),
      })
      return
    }

    const events = await findUpcomingEvents(result.data)

    res.status(200).json({ events })
  } catch (error) {
    next(error)
  }
})
router.put('/:id', requireAdmin, async (req, res, next) => {
  try {
    const id = eventIdSchema.safeParse(req.params.id)
    const result = updateEventSchema.safeParse(req.body)

    if (!id.success || !result.success) {
      res.status(400).json({
        message: 'Invalid event update data',
      })
      return
    }

    const event = await updateEvent(id.data, result.data)

    if (!event) {
      res.status(404).json({
        message: 'Event not found',
      })
      return
    }

    res.status(200).json({
      message: 'Event updated successfully',
      event,
    })
  } catch (error) {
    if (isDuplicateKeyError(error)) {
      res.status(409).json({
        message: 'Event code already exists',
      })
      return
    }

    next(error)
  }
})

router.delete('/:id', requireAdmin, async (req, res, next) => {
  try {
    const id = eventIdSchema.safeParse(req.params.id)

    if (!id.success) {
      res.status(400).json({
        message: 'Invalid event ID',
      })
      return
    }

    const event = await deleteEvent(id.data)

    if (!event) {
      res.status(404).json({
        message: 'Event not found',
      })
      return
    }

    res.status(200).json({
      message: 'Event deleted successfully',
    })
  } catch (error) {
    // Protect existing bookings and preserve historical event records.
    if (error instanceof EventHasBookingsError) {
      res.status(409).json({
        message: error.message,
      })
      return
    }

    // Forward unexpected database errors to the error handler.
    next(error)
  }
})
router.post('/:id/add-seats', requireAdmin, async (req, res, next) => {
  try {
    const id = eventIdSchema.safeParse(req.params.id)
    const result = addSeatsSchema.safeParse(req.body)

    if (!id.success || !result.success) {
      res.status(400).json({
        message: 'Invalid event ID or seat quantity',
      })
      return
    }

    const outcome = await addEventSeats(
      id.data,
      result.data.seats,
    )

    if (outcome.status === 'not_found') {
      res.status(404).json({
        message: 'Event not found',
      })
      return
    }

    if (outcome.status === 'overflow') {
      res.status(409).json({
        message: 'Maximum seat capacity exceeded',
      })
      return
    }

    res.status(200).json({
      message: 'Seats added successfully',
      event: outcome.event,
    })
  } catch (error) {
    next(error)
  }
})

// Allow authenticated users to book tickets for an upcoming event.
router.post('/:id/book', async (req, res, next) => {
  const eventId = eventIdSchema.safeParse(req.params.id)
  const input = bookEventSchema.safeParse(req.body)

  if (!eventId.success || !input.success) {
    res.status(400).json({
      message: 'Invalid booking data',
    })
    return
  }

  // Derive booking ownership from authentication, never from client input.
  const user = res.locals.user

  if (!user) {
    res.status(401).json({
      message: 'Authentication required',
    })
    return
  }

  try {
    const outcome = await bookEvent(
      user.id,
      eventId.data,
      input.data,
    )

    // Translate business outcomes into appropriate HTTP responses.
    switch (outcome.status) {
      case 'not_found':
        res.status(404).json({
          message: 'Event not found',
        })
        return

      case 'event_started':
        res.status(409).json({
          message: 'Cannot book tickets for an event that has already started',
        })
        return

      case 'insufficient_seats':
        res.status(409).json({
          message: 'Not enough seats available',
        })
        return

      case 'success':
        res.status(201).json({
          message: 'Booking confirmed successfully',
          booking: outcome.booking,
        })
        return
    }
  } catch (error) {
    // Unsupported monetary calculations abort the booking transaction.
    if (error instanceof BookingPriceError) {
      res.status(409).json({
        message: error.message,
      })
      return
    }

    next(error)
  }
})
export default router