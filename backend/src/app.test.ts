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