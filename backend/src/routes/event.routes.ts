import { Router } from 'express'
import {
  authenticate,
  requireAdmin,
} from '../middleware/auth.middleware.js'
import {
  createEventSchema,
  searchEventSchema,
} from '../validators/event.validator.js'
import {
  createEvent,
  findUpcomingEvents,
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
export default router