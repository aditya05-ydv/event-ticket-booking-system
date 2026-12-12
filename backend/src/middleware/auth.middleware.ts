import type { RequestHandler } from 'express'
import { User } from '../models/User.js'
import { verifyToken } from '../utils/jwt.js'

export const authenticate: RequestHandler = async (req, res, next) => {
  const authorization = req.headers.authorization

  const match = authorization?.match(/^Bearer\s+(\S+)$/i)

  if (!match) {
    res.status(401).json({
      message: 'Authentication required',
    })
    return
  }

  let userId: string

  try {
    userId = verifyToken(match[1])
  } catch {
    res.status(401).json({
      message: 'Invalid or expired token',
    })
    return
  }

  try {
    const user = await User.findById(userId)
      .select('_id role')
      .lean()

    if (!user) {
      res.status(401).json({
        message: 'User no longer exists',
      })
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
  if (!res.locals.user) {
    res.status(401).json({
      message: 'Authentication required',
    })
    return
  }

  if (res.locals.user.role !== 'admin') {
    res.status(403).json({
      message: 'Admin access required',
    })
    return
  }

  next()
}