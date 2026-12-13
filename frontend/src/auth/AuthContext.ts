import { createContext } from 'react'

export interface AuthUser {
  id: string
  name: string
  email: string
  role: 'user' | 'admin'
}

export interface LoginInput {
  email: string
  password: string
}

export interface RegisterInput extends LoginInput {
  name: string
}

export interface AuthSession {
  user: AuthUser
  token: string
}

export interface AuthContextValue {
  user: AuthUser | null
  token: string | null
  login: (input: LoginInput) => Promise<void>
  register: (input: RegisterInput) => Promise<void>
  logout: () => void
}

// Share authentication state across the application without prop drilling.
export const AuthContext = createContext<AuthContextValue | undefined>(
  undefined,
)