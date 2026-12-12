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