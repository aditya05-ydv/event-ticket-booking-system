import 'dotenv/config'
import mongoose from 'mongoose'
import request from 'supertest'
import { randomUUID } from 'node:crypto'
import { beforeAll, afterAll, describe, it, expect } from 'vitest'
import app from './app.js'
import { User } from './models/User.js'
import { Event } from './models/Event.js'
import { generateToken } from './utils/jwt.js'

const testDatabase = `evently_test_${randomUUID().replace(/-/g, '').slice(0, 20)}`

let userToken: string
let secondUserToken: string
let userId: string

beforeAll(async () => {
  const uri = process.env.MONGODB_URI

  if (!uri) {
    throw new Error('MONGODB_URI is not configured')
  }

  await mongoose.connect(uri, {
    dbName: testDatabase,
  })

  await User.init()

  const user = await User.create({
    name: 'Booking User',
    email: 'booking@example.com',
    password: 'unused-test-password-hash',
    role: 'user',
  })

  const secondUser = await User.create({
    name: 'Second Booking User',
    email: 'second@example.com',
    password: 'unused-test-password-hash',
    role: 'user',
  })

  userId = user.id
  userToken = generateToken(user.id)
  secondUserToken = generateToken(secondUser.id)
}, 30000)

afterAll(async () => {
  try {
    // Never delete the application database during test cleanup.
    if (mongoose.connection.db?.databaseName === testDatabase) {
      await mongoose.connection.dropDatabase()
    }
  } finally {
    await mongoose.disconnect()
  }
}, 30000)

// Each test receives an independent event to avoid shared inventory.
async function createTestEvent(overrides = {}) {
  return Event.create({
    eventCode: randomUUID(),
    name: 'Live Music Festival',
    venue: 'Delhi Arena',
    category: 'concert',
    date: new Date(Date.now() + 86400000 * 7),
    ticketPrice: 500,
    seatsAvailable: 10,
    ...overrides,
  })
}

describe('Ticket Booking API', () => {
  it('creates a confirmed booking and deducts available seats', async () => {
    const event = await createTestEvent()

    const response = await request(app)
      .post(`/api/events/${event.id}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ tickets: 3 })

    expect(response.status).toBe(201)

    const updatedEvent = await Event.findById(event.id)

    expect(updatedEvent?.seatsAvailable).toBe(7)

    const booking = await mongoose.connection
      .collection('bookings')
      .findOne({
        event: event._id,
        user: new mongoose.Types.ObjectId(userId),
      })

    expect(booking).not.toBeNull()
    expect(booking?.tickets).toBe(3)
    expect(booking?.totalPrice).toBe(1500)
    expect(booking?.status).toBe('confirmed')
    expect(booking?.createdAt).toBeInstanceOf(Date)
  })

  it('rejects bookings exceeding available seats without modifying inventory', async () => {
    const event = await createTestEvent()

    const response = await request(app)
      .post(`/api/events/${event.id}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ tickets: 11 })

    expect(response.status).toBe(409)

    const updatedEvent = await Event.findById(event.id)

    expect(updatedEvent?.seatsAvailable).toBe(10)

    const count = await mongoose.connection
      .collection('bookings')
      .countDocuments({ event: event._id })

    expect(count).toBe(0)
  })

  it.each([0, -1, 2.5, '2', null, { $ne: null }])(
    'rejects invalid ticket quantities: %j',
    async (tickets) => {
      const event = await createTestEvent()

      const response = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets })

      expect(response.status).toBe(400)

      const updatedEvent = await Event.findById(event.id)

      expect(updatedEvent?.seatsAvailable).toBe(10)
    },
  )

  it('rejects bookings for past events', async () => {
    const event = await createTestEvent({
      date: new Date(Date.now() - 86400000),
    })

    const response = await request(app)
      .post(`/api/events/${event.id}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ tickets: 2 })

    expect(response.status).toBe(409)

    const updatedEvent = await Event.findById(event.id)

    expect(updatedEvent?.seatsAvailable).toBe(10)
  })

  it('rejects bookings for sold-out events', async () => {
    const event = await createTestEvent({
      seatsAvailable: 0,
    })

    const response = await request(app)
      .post(`/api/events/${event.id}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ tickets: 1 })

    expect(response.status).toBe(409)
  })

  it('prevents overbooking when two users request the last seat concurrently', async () => {
    const event = await createTestEvent({
      seatsAvailable: 1,
    })

    // Competing requests must never sell the same remaining seat.
    const responses = await Promise.all(
      [userToken, secondUserToken].map((token) =>
        request(app)
          .post(`/api/events/${event.id}/book`)
          .set('Authorization', `Bearer ${token}`)
          .send({ tickets: 1 }),
      ),
    )

    const statuses = responses
      .map((response) => response.status)
      .sort((a, b) => a - b)

    expect(statuses).toEqual([201, 409])

    const updatedEvent = await Event.findById(event.id)

    expect(updatedEvent?.seatsAvailable).toBe(0)

    const count = await mongoose.connection
      .collection('bookings')
      .countDocuments({
        event: event._id,
        status: 'confirmed',
      })

    expect(count).toBe(1)
  })
})

describe('Booking edge cases', () => {
  it('allows booking all remaining seats', async () => {
    const event = await createTestEvent({
      seatsAvailable: 5,
    })

    const response = await request(app)
      .post(`/api/events/${event.id}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ tickets: 5 })

    expect(response.status).toBe(201)

    const updatedEvent = await Event.findById(event.id)

    // Booking exactly the available capacity must be allowed.
    expect(updatedEvent?.seatsAvailable).toBe(0)
  })

  it('returns 404 for a nonexistent event', async () => {
    const eventId = new mongoose.Types.ObjectId().toString()

    const response = await request(app)
      .post(`/api/events/${eventId}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ tickets: 1 })

    expect(response.status).toBe(404)
  })

  it('rejects malformed event IDs', async () => {
    const response = await request(app)
      .post('/api/events/invalid-id/book')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ tickets: 1 })

    expect(response.status).toBe(400)
  })

  it('rejects unauthenticated booking requests', async () => {
    const event = await createTestEvent()

    const response = await request(app)
      .post(`/api/events/${event.id}/book`)
      .send({ tickets: 1 })

    expect(response.status).toBe(401)

    const updatedEvent = await Event.findById(event.id)

    // Unauthorized requests must not affect inventory.
    expect(updatedEvent?.seatsAvailable).toBe(10)
  })

  it('preserves historical booking prices after event price changes', async () => {
    const event = await createTestEvent({
      ticketPrice: 500,
    })

    const response = await request(app)
      .post(`/api/events/${event.id}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ tickets: 2 })

    expect(response.status).toBe(201)

    await Event.findByIdAndUpdate(event.id, {
      $set: { ticketPrice: 800 },
    })

    const booking = await mongoose.connection
      .collection('bookings')
      .findOne({ event: event._id })

    // Historical bookings must retain their original purchase price.
    expect(booking?.totalPrice).toBe(1000)
  })

  it('calculates decimal ticket prices accurately', async () => {
    const event = await createTestEvent({
      ticketPrice: 0.1,
    })

    const response = await request(app)
      .post(`/api/events/${event.id}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ tickets: 3 })

    expect(response.status).toBe(201)

    const booking = await mongoose.connection
      .collection('bookings')
      .findOne({ event: event._id })

    // Prevent floating-point rounding errors in monetary calculations.
    expect(booking?.totalPrice).toBe(0.3)
  })
})

describe('Booking transaction rollback', () => {
  it('restores deducted seats when price calculation fails', async () => {
    const event = await createTestEvent({
      ticketPrice: 10.999,
      seatsAvailable: 10,
    })

    // Unsupported monetary precision triggers an error after seat deduction.
    const response = await request(app)
      .post(`/api/events/${event.id}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ tickets: 3 })

    expect(response.status).toBe(409)

    const updatedEvent = await Event.findById(event.id)

    // The aborted transaction must restore the original inventory.
    expect(updatedEvent?.seatsAvailable).toBe(10)

    const bookingCount = await mongoose.connection
      .collection('bookings')
      .countDocuments({ event: event._id })

    // A failed transaction must not leave a partial booking record.
    expect(bookingCount).toBe(0)
  })

  it('rolls back inventory changes when the total price exceeds safe limits', async () => {
    const event = await createTestEvent({
      ticketPrice: 10000000000000,
      seatsAvailable: 100,
    })

    const response = await request(app)
      .post(`/api/events/${event.id}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ tickets: 100 })

    expect(response.status).toBe(409)

    const updatedEvent = await Event.findById(event.id)

    // Monetary overflow must never result in lost inventory.
    expect(updatedEvent?.seatsAvailable).toBe(100)

    const bookingCount = await mongoose.connection
      .collection('bookings')
      .countDocuments({ event: event._id })

    expect(bookingCount).toBe(0)
  })
})
describe('Booking persistence failure', () => {
  it('rolls back seat deduction when MongoDB rejects a booking insert', async () => {
    const event = await createTestEvent({
      seatsAvailable: 10,
    })

    const firstResponse = await request(app)
      .post(`/api/events/${event.id}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ tickets: 2 })

    expect(firstResponse.status).toBe(201)

    const bookings = mongoose.connection.collection('bookings')

    // Introduce a temporary database constraint to force a real write failure.
    // Restrict the constraint to this event to avoid affecting other tests.
    const indexName = await bookings.createIndex(
      { event: 1, user: 1 },
      {
        unique: true,
        name: 'test_booking_write_failure',
        partialFilterExpression: {
          event: event._id,
        },
      },
    )

    try {
      // Seat deduction succeeds inside the transaction,
      // but MongoDB rejects the duplicate booking insert.
      const response = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 3 })

      expect(response.status).toBe(500)

      const updatedEvent = await Event.findById(event.id)

      // The failed transaction must preserve the previously committed inventory.
      expect(updatedEvent?.seatsAvailable).toBe(8)

      const records = await bookings
        .find({ event: event._id })
        .toArray()

      // Only the original successful booking should remain.
      expect(records).toHaveLength(1)
      expect(records[0]?.tickets).toBe(2)
      expect(records[0]?.status).toBe('confirmed')
    } finally {
      // Remove the temporary constraint even if an assertion fails.
      await bookings.dropIndex(indexName)
    }
  })
})
describe('My Bookings API', () => {
  it('returns only bookings owned by the authenticated user', async () => {
    const event = await createTestEvent({
      seatsAvailable: 10,
    })

    // Create bookings for two different users of the same event.
    const firstBooking = await request(app)
      .post(`/api/events/${event.id}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ tickets: 2 })

    const secondBooking = await request(app)
      .post(`/api/events/${event.id}/book`)
      .set('Authorization', `Bearer ${secondUserToken}`)
      .send({ tickets: 3 })

    expect(firstBooking.status).toBe(201)
    expect(secondBooking.status).toBe(201)

    const response = await request(app)
      .get('/api/bookings/me')
      .set('Authorization', `Bearer ${userToken}`)

    expect(response.status).toBe(200)
    expect(Array.isArray(response.body.bookings)).toBe(true)

    const bookings = response.body.bookings

    // Booking history must never expose another user's records.
    expect(bookings.length).toBeGreaterThan(0)

    expect(
      bookings.every(
        (booking: { user: string }) => booking.user === userId,
      ),
    ).toBe(true)

    expect(bookings).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          _id: firstBooking.body.booking._id,
          tickets: 2,
          totalPrice: 1000,
          status: 'confirmed',
        }),
      ]),
    )

    expect(bookings).not.toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          _id: secondBooking.body.booking._id,
        }),
      ]),
    )
  })

  it('returns event details with booking history', async () => {
    const event = await createTestEvent()

    const bookingResponse = await request(app)
      .post(`/api/events/${event.id}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ tickets: 2 })

    expect(bookingResponse.status).toBe(201)

    const response = await request(app)
      .get('/api/bookings/me')
      .set('Authorization', `Bearer ${userToken}`)

    expect(response.status).toBe(200)

    // Return event information required by the booking history interface.
    expect(response.body.bookings).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          _id: bookingResponse.body.booking._id,
          event: expect.objectContaining({
            _id: event.id,
            name: event.name,
            venue: event.venue,
            category: event.category,
            date: event.date.toISOString(),
          }),
        }),
      ]),
    )
  })

  it('returns an empty booking history for a new user', async () => {
    const user = await User.create({
      name: 'New Booking User',
      email: `${randomUUID()}@example.com`,
      password: 'unused-test-password-hash',
      role: 'user',
    })

    const token = generateToken(user.id)

    const response = await request(app)
      .get('/api/bookings/me')
      .set('Authorization', `Bearer ${token}`)

    expect(response.status).toBe(200)
    expect(response.body.bookings).toEqual([])
  })

  it('returns bookings in reverse chronological order', async () => {
    const response = await request(app)
      .get('/api/bookings/me')
      .set('Authorization', `Bearer ${userToken}`)

    expect(response.status).toBe(200)

    const dates = response.body.bookings.map(
      (booking: { createdAt: string }) =>
        new Date(booking.createdAt).getTime(),
    )

    expect(dates.length).toBeGreaterThan(1)

    // Display the most recent bookings first.
    expect(dates).toEqual(
      [...dates].sort((a, b) => b - a),
    )
  })

  it('rejects unauthenticated booking history requests', async () => {
    const response = await request(app)
      .get('/api/bookings/me')

    expect(response.status).toBe(401)
  })
})