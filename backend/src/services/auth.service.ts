import bcrypt from 'bcryptjs'
import { User } from '../models/User.js'

interface RegisterInput {
  name: string
  email: string
  password: string
}

export async function registerUser(input: RegisterInput) {
  const hashedPassword = await bcrypt.hash(input.password, 12)

  const user = await User.create({
    name: input.name,
    email: input.email,
    password: hashedPassword,
    role: 'user',
  })

  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
  }
}

interface LoginInput {
  email: string
  password: string
}

export async function loginUser(input: LoginInput) {
  const user = await User.findOne({
    email: input.email,
  }).select('+password')

  if (!user) {
    return null
  }

  const isPasswordValid = await bcrypt.compare(
    input.password,
    user.password,
  )

  if (!isPasswordValid) {
    return null
  }

  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
  }
}