import { Router } from 'express'
import { authenticate } from '../middleware/auth.middleware.js'
import {
  getUserBookings,
  cancelBooking,
} from '../services/booking.service.js'
import { bookingIdSchema } from '../validators/booking.validator.js'

const router = Router()

// Protect all booking routes with JWT authentication.
router.use(authenticate)

// Return the authenticated user's complete booking history.
router.get('/me', async (_req, res, next) => {
  const user = res.locals.user

  if (!user) {
    res.status(401).json({
      message: 'Authentication required',
    })
    return
  }

  try {
    // Use the verified user identity rather than client-supplied IDs.
    const bookings = await getUserBookings(user.id)

    res.status(200).json({
      bookings,
    })
  } catch (error) {
    // Forward unexpected database errors to the error-handling middleware.
    next(error)
  }
})
// Allow authenticated users to cancel their own confirmed bookings.
router.post('/:id/cancel', async (req, res, next) => {
  const bookingId = bookingIdSchema.safeParse(req.params.id)

  if (!bookingId.success) {
    res.status(400).json({
      message: 'Invalid booking ID',
    })
    return
  }

  // Obtain booking ownership from the verified authentication context.
  const user = res.locals.user

  if (!user) {
    res.status(401).json({
      message: 'Authentication required',
    })
    return
  }

  try {
    const outcome = await cancelBooking(
      user.id,
      bookingId.data,
    )

    // Translate cancellation outcomes into appropriate HTTP responses.
    switch (outcome.status) {
      case 'not_found':
        // Avoid revealing the existence of another user's booking.
        res.status(404).json({
          message: 'Booking not found',
        })
        return

      case 'already_cancelled':
        res.status(409).json({
          message: 'Booking has already been cancelled',
        })
        return

      case 'event_not_found':
        res.status(409).json({
          message: 'The associated event no longer exists',
        })
        return

      case 'event_started':
        res.status(409).json({
          message: 'Cannot cancel a booking after the event has started',
        })
        return

      case 'inventory_overflow':
        res.status(409).json({
          message: 'Unable to restore seats due to inventory limits',
        })
        return

      case 'success':
        res.status(200).json({
          message: 'Booking cancelled successfully',
          booking: outcome.booking,
        })
        return
    }
  } catch (error) {
    // Forward unexpected errors after the transaction has been aborted.
    next(error)
  }
})
export default router