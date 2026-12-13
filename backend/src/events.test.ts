import 'dotenv/config'
import mongoose from 'mongoose'
import request from 'supertest'
import { randomUUID } from 'node:crypto'
import { beforeAll, afterAll, describe, it, expect } from 'vitest'
import app from './app.js'
import { User } from './models/User.js'
import { generateToken } from './utils/jwt.js'

const testDatabase = `evently_test_${randomUUID().replace(/-/g, '').slice(0, 20)}`

let adminToken: string

beforeAll(async () => {
  const uri = process.env.MONGODB_URI

  if (!uri) {
    throw new Error('MONGODB_URI is not configured')
  }

  await mongoose.connect(uri, {
    dbName: testDatabase,
  })

  const admin = await User.create({
    name: 'Test Admin',
    email: 'admin@example.com',
    password: 'unused-test-password-hash',
    role: 'admin',
  })

  adminToken = generateToken(admin.id)
}, 30000)

afterAll(async () => {
  try {
    if (mongoose.connection.db?.databaseName === testDatabase) {
      await mongoose.connection.dropDatabase()
    }
  } finally {
    await mongoose.disconnect()
  }
}, 30000)

function createEventData(overrides = {}) {
  return {
    eventCode: randomUUID(),
    name: 'Live Music Festival',
    venue: 'New Delhi',
    category: 'concert',
    date: new Date(Date.now() + 86400000 * 7).toISOString(),
    ticketPrice: 999,
    seatsAvailable: 100,
    ...overrides,
  }
}

describe('Event creation API', () => {
  it('allows an admin to create and persist an event', async () => {
    const event = createEventData()

    const response = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(event)

    expect(response.status).toBe(201)

    const savedEvent = await mongoose.connection
      .collection('events')
      .findOne({ eventCode: event.eventCode })

    expect(savedEvent).not.toBeNull()
    expect(savedEvent?.name).toBe(event.name)
    expect(savedEvent?.seatsAvailable).toBe(100)
    expect(savedEvent?.ticketPrice).toBe(999)
  })

  it('rejects duplicate event codes', async () => {
    const event = createEventData()

    const first = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(event)

    expect(first.status).toBe(201)

    const second = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(event)

    expect(second.status).toBe(409)
  })

  it.each([
    { name: '' },
    { venue: '' },
    { category: 'invalid-category' },
    { ticketPrice: -100 },
    { seatsAvailable: -1 },
    { seatsAvailable: 2.5 },
    { date: 'invalid-date' },
    { eventCode: '' },
    { name: { $ne: null } },
  ])('rejects invalid event data: %j', async (invalidData) => {
    const response = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(createEventData(invalidData))

    expect(response.status).toBe(400)
  })
})

describe('Event listing and search API', () => {
  const now = Date.now()
  const day = 24 * 60 * 60 * 1000

  beforeAll(async () => {
    await mongoose.connection.collection('events').insertMany([
      {
        ...createEventData(),
        name: 'Summer Music Festival',
        venue: 'Delhi Arena',
        category: 'concert',
        date: new Date(now + 2 * day),
        ticketPrice: 500,
      },
      {
        ...createEventData(),
        name: 'Technology Conference',
        venue: 'Bangalore Convention Centre',
        category: 'conference',
        date: new Date(now + 5 * day),
        ticketPrice: 1500,
      },
      {
        ...createEventData(),
        name: 'Past Music Festival',
        venue: 'Delhi Arena',
        category: 'concert',
        date: new Date(now - day),
        ticketPrice: 300,
      },
    ])
  })

  it('returns only upcoming events in chronological order', async () => {
    const response = await request(app)
      .get('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)

    expect(response.status).toBe(200)
    expect(response.body.events.length).toBeGreaterThanOrEqual(2)

    const dates = response.body.events.map(
      (event: { date: string }) => new Date(event.date).getTime(),
    )

    expect(dates.every((date: number) => date > now)).toBe(true)
    expect(dates).toEqual([...dates].sort((a, b) => a - b))
  })

  it.each([
    { name: 'summer music' },
    { venue: 'delhi arena' },
    { category: 'concert', maxPrice: 600 },
    { minPrice: 400, maxPrice: 600 },
    {
      startDate: new Date(now + day).toISOString(),
      endDate: new Date(now + 3 * day).toISOString(),
    },
    {
      name: 'music',
      venue: 'delhi',
      category: 'concert',
      minPrice: 400,
      maxPrice: 600,
    },
  ])('filters upcoming events correctly: %j', async (filters) => {
    const response = await request(app)
      .get('/api/events/search')
      .set('Authorization', `Bearer ${adminToken}`)
      .query(filters)

    expect(response.status).toBe(200)
    expect(response.body.events).toHaveLength(1)
    expect(response.body.events[0].name).toBe('Summer Music Festival')
  })

  it('returns an empty array when no events match', async () => {
    const response = await request(app)
      .get('/api/events/search')
      .set('Authorization', `Bearer ${adminToken}`)
      .query({ name: 'Nonexistent Event' })

    expect(response.status).toBe(200)
    expect(response.body.events).toEqual([])
  })

  it('treats regex characters as literal search text', async () => {
    const response = await request(app)
      .get('/api/events/search')
      .set('Authorization', `Bearer ${adminToken}`)
      .query({ name: '.*' })

    expect(response.status).toBe(200)
    expect(response.body.events).toEqual([])
  })

  it.each([
    { category: 'invalid' },
    { minPrice: -100 },
    { minPrice: 1000, maxPrice: 500 },
    { startDate: 'invalid-date' },
    { 'name[$ne]': 'test' },
    {
      startDate: new Date(now + 5 * day).toISOString(),
      endDate: new Date(now + day).toISOString(),
    },
  ])('rejects invalid search filters: %j', async (filters) => {
    const response = await request(app)
      .get('/api/events/search')
      .set('Authorization', `Bearer ${adminToken}`)
      .query(filters)

    expect(response.status).toBe(400)
  })
})

describe('Event administration API', () => {
  async function createTestEvent() {
    const response = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(createEventData())

    expect(response.status).toBe(201)

    return response.body.event
  }

  it('allows an admin to update event details', async () => {
    const event = await createTestEvent()

    const response = await request(app)
      .put(`/api/events/${event._id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: 'Updated Music Festival',
        ticketPrice: 1200,
      })

    expect(response.status).toBe(200)

    const savedEvent = await mongoose.connection
      .collection('events')
      .findOne({ eventCode: event.eventCode })

    expect(savedEvent?.name).toBe('Updated Music Festival')
    expect(savedEvent?.ticketPrice).toBe(1200)
    expect(savedEvent?.seatsAvailable).toBe(100)
  })

  it('rejects duplicate event codes during updates', async () => {
    const first = await createTestEvent()
    const second = await createTestEvent()

    const response = await request(app)
      .put(`/api/events/${second._id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ eventCode: first.eventCode })

    expect(response.status).toBe(409)

    const savedEvent = await mongoose.connection
      .collection('events')
      .findOne({ eventCode: second.eventCode })

    expect(savedEvent).not.toBeNull()
  })

  it('rejects invalid event updates', async () => {
    const event = await createTestEvent()

    const response = await request(app)
      .put(`/api/events/${event._id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ ticketPrice: -500 })

    expect(response.status).toBe(400)
  })

  it('allows an admin to delete an event', async () => {
    const event = await createTestEvent()

    const response = await request(app)
      .delete(`/api/events/${event._id}`)
      .set('Authorization', `Bearer ${adminToken}`)

    expect(response.status).toBe(200)

    const savedEvent = await mongoose.connection
      .collection('events')
      .findOne({ eventCode: event.eventCode })

    expect(savedEvent).toBeNull()
  })

  it('allows an admin to add available seats', async () => {
    const event = await createTestEvent()

    const response = await request(app)
      .post(`/api/events/${event._id}/add-seats`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ seats: 50 })

    expect(response.status).toBe(200)

    const savedEvent = await mongoose.connection
      .collection('events')
      .findOne({ eventCode: event.eventCode })

    expect(savedEvent?.seatsAvailable).toBe(150)
  })

  it.each([0, -10, 2.5, '50'])(
    'rejects invalid seat quantities: %j',
    async (seats) => {
      const event = await createTestEvent()

      const response = await request(app)
        .post(`/api/events/${event._id}/add-seats`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ seats })

      expect(response.status).toBe(400)

      const savedEvent = await mongoose.connection
        .collection('events')
        .findOne({ eventCode: event.eventCode })

      expect(savedEvent?.seatsAvailable).toBe(100)
    },
  )

  it('rejects malformed event IDs', async () => {
    const response = await request(app)
      .delete('/api/events/invalid-id')
      .set('Authorization', `Bearer ${adminToken}`)

    expect(response.status).toBe(400)
  })

  it('returns 404 when updating a nonexistent event', async () => {
    const id = new mongoose.Types.ObjectId().toString()

    const response = await request(app)
      .put(`/api/events/${id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'Updated Event' })

    expect(response.status).toBe(404)
  })

  it('prevents lost updates during concurrent seat additions', async () => {
    const event = await createTestEvent()

    const responses = await Promise.all(
      [20, 30].map((seats) =>
        request(app)
          .post(`/api/events/${event._id}/add-seats`)
          .set('Authorization', `Bearer ${adminToken}`)
          .send({ seats }),
      ),
    )

    expect(responses.every((response) => response.status === 200))
      .toBe(true)

    const savedEvent = await mongoose.connection
      .collection('events')
      .findOne({ eventCode: event.eventCode })

    expect(savedEvent?.seatsAvailable).toBe(150)
  })
})
