import express from 'express'
import authRoutes from './routes/auth.routes.js'
import eventRoutes from './routes/event.routes.js'

const app = express()

app.use(express.json())

app.get('/api/health', (_req, res) => {
  res.status(200).json({ status: 'ok' })
})

app.use('/api/auth', authRoutes)
app.use('/api/events', eventRoutes)

export default app