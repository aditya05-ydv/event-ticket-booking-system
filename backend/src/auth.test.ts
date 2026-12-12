import 'dotenv/config'
import mongoose from 'mongoose'
import request from 'supertest'
import { randomUUID } from 'node:crypto'
import { beforeAll, afterAll, describe, it, expect } from 'vitest'
import app from './app.js'

const testDatabase = `evently_test_${randomUUID().replace(/-/g, '').slice(0, 20)}`

beforeAll(async () => {
  const uri = process.env.MONGODB_URI

  if (!uri) {
    throw new Error('MONGODB_URI is not configured')
  }

  await mongoose.connect(uri, {
    dbName: testDatabase,
  })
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

describe('Registration API', () => {
  it('registers a new user successfully', async () => {
    const response = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Test User',
        email: 'test@example.com',
        password: 'SecureTest123',
      })

    expect(response.status).toBe(201)
    expect(response.body.user.email).toBe('test@example.com')
    expect(response.body.user).not.toHaveProperty('password')
  })
})