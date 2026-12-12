import jwt from 'jsonwebtoken'

function getJwtSecret(): string {
  const secret = process.env.JWT_SECRET

  if (!secret || secret.length < 64) {
    throw new Error('JWT_SECRET is missing or insecure')
  }

  return secret
}

export function generateToken(userId: string): string {
  return jwt.sign({}, getJwtSecret(), {
    subject: userId,
    algorithm: 'HS256',
    expiresIn: '24h',
    issuer: 'evently-api',
    audience: 'evently-client',
  })
}

export function verifyToken(token: string): string {
  const payload = jwt.verify(token, getJwtSecret(), {
    algorithms: ['HS256'],
    issuer: 'evently-api',
    audience: 'evently-client',
  })

  if (typeof payload === 'string' || !payload.sub) {
    throw new Error('Invalid token payload')
  }

  return payload.sub
}