import jwt from 'jsonwebtoken'
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { generateToken, verifyToken } from './jwt.js'

const testSecret = 'a'.repeat(128)
const userId = '507f1f77bcf86cd799439011'

describe('JWT security', () => {
  beforeEach(() => {
    vi.stubEnv('JWT_SECRET', testSecret)
  })

  afterEach(() => {
    vi.unstubAllEnvs()
  })

  it('generates a valid token containing the user identity', () => {
    const token = generateToken(userId)

    expect(verifyToken(token)).toBe(userId)
  })

  it('rejects tokens signed with a different secret', () => {
    const token = jwt.sign({}, 'b'.repeat(128), {
      subject: userId,
      algorithm: 'HS256',
      issuer: 'evently-api',
      audience: 'evently-client',
    })

    expect(() => verifyToken(token)).toThrow()
  })

  it('rejects expired tokens', () => {
    const token = jwt.sign({}, testSecret, {
      subject: userId,
      algorithm: 'HS256',
      expiresIn: -1,
      issuer: 'evently-api',
      audience: 'evently-client',
    })

    expect(() => verifyToken(token)).toThrow()
  })

  it('rejects malformed tokens', () => {
    expect(() => verifyToken('invalid-token')).toThrow()
  })

  it('rejects tokens signed with an unexpected algorithm', () => {
    const token = jwt.sign({}, testSecret, {
      subject: userId,
      algorithm: 'HS384',
      issuer: 'evently-api',
      audience: 'evently-client',
    })

    expect(() => verifyToken(token)).toThrow()
  })

  it('rejects tokens without an expiration claim', () => {
    const token = jwt.sign({}, testSecret, {
      subject: userId,
      algorithm: 'HS256',
      issuer: 'evently-api',
      audience: 'evently-client',
    })

    expect(() => verifyToken(token)).toThrow()
  })
})

