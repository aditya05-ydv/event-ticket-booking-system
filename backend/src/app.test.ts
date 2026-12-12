import request from 'supertest'
import { describe, it, expect } from 'vitest'
import app from './app'

describe('Health API', () => {
  it('returns a successful response when the server is healthy', async () => {
    const response = await request(app).get('/api/health')

    expect(response.status).toBe(200)
    expect(response.body).toEqual({
      status: 'ok',
    })
  })
})
describe('API security and error handling', () => {
  it('includes secure HTTP response headers', async () => {
    const response = await request(app).get('/api/health')

    expect(response.status).toBe(200)
    expect(response.headers['x-content-type-options']).toBe('nosniff')
    expect(response.headers['x-powered-by']).toBeUndefined()
  })

  it('allows requests from the configured frontend origin', async () => {
    const response = await request(app)
      .get('/api/health')
      .set('Origin', 'http://localhost:5173')

    expect(response.headers['access-control-allow-origin'])
      .toBe('http://localhost:5173')
  })

  it('does not grant CORS access to untrusted origins', async () => {
    const response = await request(app)
      .get('/api/health')
      .set('Origin', 'https://untrusted.example.com')

    // Browsers must not receive permission to read responses from untrusted origins.
    expect(response.headers['access-control-allow-origin'])
      .toBeUndefined()
  })

  it('returns a JSON error for malformed request bodies', async () => {
    const response = await request(app)
      .post('/api/auth/login')
      .set('Content-Type', 'application/json')
      .send('{"email":')

    expect(response.status).toBe(400)
    expect(response.body.message).toBeDefined()
  })

  it('returns a consistent JSON response for unknown endpoints', async () => {
    const response = await request(app)
      .get('/api/unknown-route')

    expect(response.status).toBe(404)
    expect(response.body.message).toBeDefined()
  })
})
describe('Authentication rate limiting', () => {
  it('limits excessive authentication requests without blocking public health checks', async () => {
    // Use invalid payloads to test rate limiting without database writes.
    for (let attempt = 0; attempt < 30; attempt++) {
      const response = await request(app)
        .post('/api/auth/login')
        .send({})

      expect(response.status).toBe(400)
    }

    // Login and registration share the same authentication request limit.
    const blockedResponse = await request(app)
      .post('/api/auth/register')
      .send({})

    expect(blockedResponse.status).toBe(429)
    expect(blockedResponse.body.message).toBeDefined()
    expect(blockedResponse.headers['retry-after']).toBeDefined()

    // Authentication rate limiting must not affect unrelated endpoints.
    const healthResponse = await request(app).get('/api/health')

    expect(healthResponse.status).toBe(200)
  })
})