import { Router } from 'express'
import { registerUser, loginUser } from '../services/auth.service.js'
import { registerSchema, loginSchema } from '../validators/auth.validator.js'
import { generateToken } from '../utils/jwt.js'

const router = Router()

router.post('/register', async (req, res, next) => {
  try {
    const result = registerSchema.safeParse(req.body)

    if (!result.success) {
      res.status(400).json({
        message: 'Invalid registration data',
        errors: result.error.issues.map((issue) => ({
          field: issue.path.join('.'),
          message: issue.message,
        })),
      })
      return
    }

    const user = await registerUser(result.data)

    res.status(201).json({
      message: 'User registered successfully',
      user,
    })
  } catch (error) {
    if (
      typeof error === 'object' &&
      error !== null &&
      'code' in error &&
      error.code === 11000
    ) {
      res.status(409).json({
        message: 'Email is already registered',
      })
      return
    }

    next(error)
  }
})

router.post('/login', async (req, res, next) => {
  try {
    const result = loginSchema.safeParse(req.body)

    if (!result.success) {
      res.status(400).json({
        message: 'Invalid login data',
      })
      return
    }

    const user = await loginUser(result.data)

    if (!user) {
      res.status(401).json({
        message: 'Invalid email or password',
      })
      return
    }

    const token = generateToken(user.id)

    res.status(200).json({
      message: 'Login successful',
      token,
      user,
    })
  } catch (error) {
    next(error)
  }
})

export default router