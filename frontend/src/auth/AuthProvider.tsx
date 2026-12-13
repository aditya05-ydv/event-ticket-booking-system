import { useState, type ReactNode } from 'react'

import { AuthContext } from './AuthContext'
import type {
  AuthSession,
  LoginInput,
  RegisterInput,
} from './AuthContext'

import { apiRequest } from '../services/api'

const SESSION_KEY = 'evently.session'

// Restore a valid session when the application is reloaded.
function restoreSession(): AuthSession | null {
  try {
    const storedSession = sessionStorage.getItem(SESSION_KEY)

    if (!storedSession) {
      return null
    }

    const session = JSON.parse(storedSession) as AuthSession

    if (
      typeof session.token !== 'string' ||
      !session.token ||
      !session.user ||
      typeof session.user.id !== 'string' ||
      typeof session.user.name !== 'string' ||
      typeof session.user.email !== 'string' ||
      !['user', 'admin'].includes(session.user.role)
    ) {
      sessionStorage.removeItem(SESSION_KEY)
      return null
    }

    return session
  } catch {
    return null
  }
}

interface AuthProviderProps {
  children: ReactNode
}

export function AuthProvider({ children }: AuthProviderProps) {
  const [session, setSession] = useState<AuthSession | null>(
    restoreSession,
  )

  // Authenticate the user and persist the session for page reloads.
  async function login(input: LoginInput): Promise<void> {
    const authenticatedSession = await apiRequest<AuthSession>(
      '/auth/login',
      {
        method: 'POST',
        body: input,
      },
    )

    sessionStorage.setItem(
      SESSION_KEY,
      JSON.stringify(authenticatedSession),
    )

    setSession(authenticatedSession)
  }

  // Create a new account without automatically signing the user in.
  async function register(input: RegisterInput): Promise<void> {
    await apiRequest('/auth/register', {
      method: 'POST',
      body: input,
    })
  }

  // Remove stored credentials and reset authentication state.
  function logout(): void {
    sessionStorage.removeItem(SESSION_KEY)
    setSession(null)
  }

  return (
    <AuthContext.Provider
      value={{
        user: session?.user ?? null,
        token: session?.token ?? null,
        login,
        register,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}