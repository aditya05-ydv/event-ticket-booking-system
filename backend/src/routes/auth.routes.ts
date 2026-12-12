import { Router } from 'express'
import { registerUser } from '../services/auth.service.js'
import { registerSchema } from '../validators/auth.validator.js'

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

export default router