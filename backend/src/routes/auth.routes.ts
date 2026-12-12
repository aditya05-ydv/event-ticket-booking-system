import { Router } from 'express'
import { registerUser } from '../services/auth.service.js'

const router = Router()

router.post('/register', async (req, res, next) => {
  try {
    const user = await registerUser(req.body)

    res.status(201).json({
      message: 'User registered successfully',
      user,
    })
  } catch (error) {
    next(error)
  }
})

export default router