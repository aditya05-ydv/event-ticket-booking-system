import express, { type ErrorRequestHandler } from 'express'
import cors from 'cors'
import helmet from 'helmet'
import { rateLimit } from 'express-rate-limit'

import authRoutes from './routes/auth.routes.js'
import eventRoutes from './routes/event.routes.js'
import bookingRoutes from './routes/booking.routes.js'

const app = express()

// Apply secure HTTP headers and hide framework information.
app.disable('x-powered-by')
app.use(helmet())

// Allow browser access only from configured frontend origins.
const allowedOrigins = (
  process.env.FRONTEND_URL || 'http://localhost:5173'
)
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean)

app.use(cors({ origin: allowedOrigins }))

// Parse JSON request bodies with a controlled size limit.
app.use(express.json({ limit: '100kb' }))

// Health endpoint for monitoring API availability.
app.get('/api/health', (_req, res) => {
  res.status(200).json({ status: 'ok' })
})

// Register application routes.
// Restrict excessive authentication requests to reduce brute-force attacks.
const authRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: {
    message: 'Too many authentication requests. Please try again later.',
  },
})

// Apply a shared rate limit to registration and login endpoints.
app.use('/api/auth', authRateLimiter, authRoutes)
app.use('/api/events', eventRoutes)
app.use('/api/bookings', bookingRoutes)

// Return a consistent response for unmatched routes.
app.use((_req, res) => {
  res.status(404).json({
    message: 'API endpoint not found',
  })
})

// Centralize error responses without exposing sensitive internal details.
const errorHandler: ErrorRequestHandler = (
  error: unknown,
  _req,
  res,
  next,
) => {
  if (res.headersSent) {
    next(error)
    return
  }

  if (typeof error === 'object' && error !== null && 'type' in error) {
    if (error.type === 'entity.parse.failed') {
      res.status(400).json({
        message: 'Invalid JSON request body',
      })
      return
    }

    if (error.type === 'entity.too.large') {
      res.status(413).json({
        message: 'Request body is too large',
      })
      return
    }
  }

  // Avoid logging credentials, request bodies or database connection details.
  console.error(
    'Unhandled API error:',
    error instanceof Error ? error.name : 'UnknownError',
  )

  res.status(500).json({
    message: 'Internal server error',
  })
}

app.use(errorHandler)

export default app