import { Router } from 'express'
import {
  authenticate,
  requireAdmin,
} from '../middleware/auth.middleware.js'

const router = Router()

router.use(authenticate)

router.post('/', requireAdmin)

export default router