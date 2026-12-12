import type { RequestHandler, Response } from 'express'
import { User } from '../models/User.js'
import { verifyToken } from '../utils/jwt.js'

interface AuthenticatedUser {
  id: string
  role: string
}

declare global {
  namespace Express {
    interface Locals {
      user?: AuthenticatedUser
    }
  }
}

function rejectAuthentication(
  res: Response,
  message: string,
): void {
  res.status(401).json({ message })
}

export const authenticate: RequestHandler = async (req, res, next) => {
  const authorization = req.headers.authorization
  const match = authorization?.match(/^Bearer\s+(\S+)$/i)

  if (!match) {
    rejectAuthentication(res, 'Authentication required')
    return
  }

  let userId: string

  try {
    userId = verifyToken(match[1])
  } catch {
    rejectAuthentication(res, 'Invalid or expired token')
    return
  }

  try {
    const user = await User.findById(userId)
      .select('_id role')
      .lean()

    if (!user) {
      rejectAuthentication(res, 'User no longer exists')
      return
    }

    res.locals.user = {
      id: user._id.toString(),
      role: user.role,
    }

    next()
  } catch (error) {
    next(error)
  }
}

export const requireAdmin: RequestHandler = (_req, res, next) => {
  const user = res.locals.user

  if (!user) {
    rejectAuthentication(res, 'Authentication required')
    return
  }

  if (user.role !== 'admin') {
    res.status(403).json({
      message: 'Admin access required',
    })
    return
  }

  next()
}