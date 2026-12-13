import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import { AuthProvider } from './AuthProvider'
import { useAuth } from './useAuth'
import { apiRequest } from '../services/api'

vi.mock('../services/api', () => ({
  apiRequest: vi.fn(),
}))

const mockUser = {
  id: 'user-123',
  name: 'Test User',
  email: 'test@example.com',
  role: 'user',
}

// Expose authentication behavior through a minimal test component.
function AuthTestComponent() {
  const { user, token, login, logout, register } = useAuth()

  return (
    <div>
      <p>{user?.name ?? 'Guest'}</p>
      <p>{token ?? 'No token'}</p>

      <button
        onClick={() =>
          void login({
            email: 'test@example.com',
            password: 'Password123',
          })
        }
      >
        Login
      </button>

      <button
        onClick={() =>
          void register({
            name: 'Test User',
            email: 'test@example.com',
            password: 'Password123',
          })
        }
      >
        Register
      </button>

      <button onClick={logout}>Logout</button>
    </div>
  )
}

function renderAuth() {
  return render(
    <AuthProvider>
      <AuthTestComponent />
    </AuthProvider>,
  )
}

beforeEach(() => {
  sessionStorage.clear()
  vi.mocked(apiRequest).mockReset()
})

describe('Authentication session', () => {
  it('starts with an unauthenticated user', () => {
    renderAuth()

    expect(screen.getByText('Guest')).toBeInTheDocument()
    expect(screen.getByText('No token')).toBeInTheDocument()
  })

  it('authenticates a user and stores the session after login', async () => {
    vi.mocked(apiRequest).mockResolvedValue({
      user: mockUser,
      token: 'test-jwt-token',
    })

    renderAuth()

    await userEvent.click(
      screen.getByRole('button', { name: 'Login' }),
    )

    expect(await screen.findByText('Test User')).toBeInTheDocument()
    expect(screen.getByText('test-jwt-token')).toBeInTheDocument()

    expect(apiRequest).toHaveBeenCalledWith('/auth/login', {
      method: 'POST',
      body: {
        email: 'test@example.com',
        password: 'Password123',
      },
    })

    expect(sessionStorage.getItem('evently.session')).not.toBeNull()
  })

  it('restores the authenticated session after a page reload', () => {
    // Simulate a session saved during an earlier login.
    sessionStorage.setItem(
      'evently.session',
      JSON.stringify({
        user: mockUser,
        token: 'test-jwt-token',
      }),
    )

    renderAuth()

    expect(screen.getByText('Test User')).toBeInTheDocument()
    expect(screen.getByText('test-jwt-token')).toBeInTheDocument()
  })

  it('clears authentication state and stored credentials on logout', async () => {
    sessionStorage.setItem(
      'evently.session',
      JSON.stringify({
        user: mockUser,
        token: 'test-jwt-token',
      }),
    )

    renderAuth()

    await userEvent.click(
      screen.getByRole('button', { name: 'Logout' }),
    )

    expect(screen.getByText('Guest')).toBeInTheDocument()
    expect(screen.getByText('No token')).toBeInTheDocument()
    expect(sessionStorage.getItem('evently.session')).toBeNull()
  })

  it('registers a user without automatically authenticating them', async () => {
    vi.mocked(apiRequest).mockResolvedValue({
      message: 'Registration successful',
      user: mockUser,
    })

    renderAuth()

    await userEvent.click(
      screen.getByRole('button', { name: 'Register' }),
    )

    await waitFor(() => {
      expect(apiRequest).toHaveBeenCalledWith('/auth/register', {
        method: 'POST',
        body: {
          name: 'Test User',
          email: 'test@example.com',
          password: 'Password123',
        },
      })
    })

    expect(screen.getByText('Guest')).toBeInTheDocument()
    expect(sessionStorage.getItem('evently.session')).toBeNull()
  })
})