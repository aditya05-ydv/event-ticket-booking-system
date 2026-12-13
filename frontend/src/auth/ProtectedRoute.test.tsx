import { beforeEach, describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'

import { AuthProvider } from './AuthProvider'
import { ProtectedRoute } from './ProtectedRoute'

// Simulate an authenticated user with the specified role.
function createSession(role: 'user' | 'admin') {
  sessionStorage.setItem(
    'evently.session',
    JSON.stringify({
      token: 'test-jwt-token',
      user: {
        id: 'user-123',
        name: 'Test User',
        email: 'test@example.com',
        role,
      },
    }),
  )
}

function renderProtectedPage(path: string) {
  return render(
    <AuthProvider>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="/login" element={<h1>Login Page</h1>} />
          <Route path="/" element={<h1>Events Dashboard</h1>} />

          <Route element={<ProtectedRoute />}>
            <Route
              path="/my-bookings"
              element={<h1>My Bookings</h1>}
            />
          </Route>

          <Route element={<ProtectedRoute adminOnly />}>
            <Route
              path="/admin"
              element={<h1>Admin Dashboard</h1>}
            />
          </Route>
        </Routes>
      </MemoryRouter>
    </AuthProvider>,
  )
}

beforeEach(() => {
  sessionStorage.clear()
})

describe('Protected routes', () => {
  it('redirects unauthenticated users to login', () => {
    renderProtectedPage('/my-bookings')

    expect(screen.getByText('Login Page')).toBeInTheDocument()
    expect(screen.queryByText('My Bookings')).not.toBeInTheDocument()
  })

  it('allows authenticated users to access their bookings', () => {
    createSession('user')
    renderProtectedPage('/my-bookings')

    expect(screen.getByText('My Bookings')).toBeInTheDocument()
  })

  it('redirects unauthenticated users away from the admin dashboard', () => {
    renderProtectedPage('/admin')

    expect(screen.getByText('Login Page')).toBeInTheDocument()
    expect(screen.queryByText('Admin Dashboard')).not.toBeInTheDocument()
  })

  it('prevents normal users from accessing admin pages', () => {
    createSession('user')
    renderProtectedPage('/admin')

    expect(screen.getByText('Events Dashboard')).toBeInTheDocument()
    expect(screen.queryByText('Admin Dashboard')).not.toBeInTheDocument()
  })

  it('allows administrators to access the admin dashboard', () => {
    createSession('admin')
    renderProtectedPage('/admin')

    expect(screen.getByText('Admin Dashboard')).toBeInTheDocument()
  })
})