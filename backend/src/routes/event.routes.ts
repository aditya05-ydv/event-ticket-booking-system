import { Router } from 'express'
import {
  authenticate,
  requireAdmin,
} from '../middleware/auth.middleware.js'
import { createEventSchema } from '../validators/event.validator.js'
import { createEvent } from '../services/event.service.js'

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
    if (
      typeof error === 'object' &&
      error !== null &&
      'code' in error &&
      error.code === 11000
    ) {
      res.status(409).json({
        message: 'Event code already exists',
      })
      return
    }

    next(error)
  }
})

export default router