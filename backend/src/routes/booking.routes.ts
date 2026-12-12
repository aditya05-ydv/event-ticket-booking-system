import { Router } from 'express'
import { authenticate } from '../middleware/auth.middleware.js'
import { getUserBookings } from '../services/booking.service.js'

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

export default router