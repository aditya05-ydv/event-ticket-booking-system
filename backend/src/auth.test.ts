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
describe('Registration security', () => {
  it('rejects an invalid email address', async () => {
    const response = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Invalid User',
        email: 'invalid-email',
        password: 'SecureTest123',
      })

    expect(response.status).toBe(400)
  })

  it('rejects a weak password', async () => {
    const response = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Test User',
        email: 'weak@example.com',
        password: '123',
      })

    expect(response.status).toBe(400)
  })

  it('rejects duplicate email registration', async () => {
    const user = {
      name: 'Duplicate User',
      email: 'duplicate@example.com',
      password: 'SecureTest123',
    }

    const first = await request(app)
      .post('/api/auth/register')
      .send(user)

    expect(first.status).toBe(201)

    const second = await request(app)
      .post('/api/auth/register')
      .send(user)

    expect(second.status).toBe(409)
  })

  it('rejects NoSQL injection objects', async () => {
    const response = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Test User',
        email: { $ne: null },
        password: 'SecureTest123',
      })

    expect(response.status).toBe(400)
  })

  it('prevents unauthorized admin registration', async () => {
    const response = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Test Admin',
        email: 'admin-test@example.com',
        password: 'SecureTest123',
        role: 'admin',
      })

    expect(response.status).toBe(400)
  })

  it('rejects missing required fields', async () => {
    const response = await request(app)
      .post('/api/auth/register')
      .send({})

    expect(response.status).toBe(400)
  })
})

describe('Login API', () => {
  it('logs in a registered user and returns a JWT token', async () => {
    const user = {
      name: 'Login User',
      email: 'login@example.com',
      password: 'SecureTest123',
    }

    await request(app)
      .post('/api/auth/register')
      .send(user)

    const response = await request(app)
      .post('/api/auth/login')
      .send({
        email: user.email,
        password: user.password,
      })

    expect(response.status).toBe(200)
    expect(response.body.token).toEqual(expect.any(String))
    expect(response.body.user.email).toBe(user.email)
    expect(response.body.user).not.toHaveProperty('password')
  })

  it('rejects an incorrect password', async () => {
    const response = await request(app)
      .post('/api/auth/login')
      .send({
        email: 'login@example.com',
        password: 'WrongPassword123',
      })

    expect(response.status).toBe(401)
  })

  it('rejects an unregistered email', async () => {
    const response = await request(app)
      .post('/api/auth/login')
      .send({
        email: 'unknown@example.com',
        password: 'SecureTest123',
      })

    expect(response.status).toBe(401)
  })

  it('rejects NoSQL injection attempts', async () => {
    const response = await request(app)
      .post('/api/auth/login')
      .send({
        email: { $ne: null },
        password: { $ne: null },
      })

    expect(response.status).toBe(400)
  })

  it('rejects missing login credentials', async () => {
    const response = await request(app)
      .post('/api/auth/login')
      .send({})

    expect(response.status).toBe(400)
  })
})

describe('Protected API access', () => {
  it('rejects requests without an authentication token', async () => {
    const response = await request(app)
      .get('/api/events')

    expect(response.status).toBe(401)
  })

  it('rejects requests with an invalid token', async () => {
    const response = await request(app)
      .get('/api/events')
      .set('Authorization', 'Bearer invalid-token')

    expect(response.status).toBe(401)
  })

  it('rejects tokens belonging to deleted users', async () => {
    const user = {
      name: 'Deleted User',
      email: 'deleted@example.com',
      password: 'SecureTest123',
    }

    const registration = await request(app)
      .post('/api/auth/register')
      .send(user)

    expect(registration.status).toBe(201)

    const login = await request(app)
      .post('/api/auth/login')
      .send({
        email: user.email,
        password: user.password,
      })

    expect(login.status).toBe(200)

    await mongoose.connection.collection('users').deleteOne({
      email: user.email,
    })

    const response = await request(app)
      .get('/api/events')
      .set('Authorization', `Bearer ${login.body.token}`)

    expect(response.status).toBe(401)
  })

  it('prevents normal users from creating events', async () => {
    const user = {
      name: 'Regular User',
      email: 'regular@example.com',
      password: 'SecureTest123',
    }

    const registration = await request(app)
      .post('/api/auth/register')
      .send(user)

    expect(registration.status).toBe(201)

    const login = await request(app)
      .post('/api/auth/login')
      .send({
        email: user.email,
        password: user.password,
      })

    expect(login.status).toBe(200)

    const response = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${login.body.token}`)
      .send({})

    expect(response.status).toBe(403)
  })
})