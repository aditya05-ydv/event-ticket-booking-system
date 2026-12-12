import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, it, expect } from 'vitest'
import App from '../App'

// Create a simulated authenticated session for integration tests.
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

// Render the actual application at the admin route.
function renderAdminPage() {
  return render(
    <MemoryRouter initialEntries={['/admin']}>
      <App />
    </MemoryRouter>,
  )
}

beforeEach(() => {
  sessionStorage.clear()
})

describe('Admin Dashboard', () => {
  it('displays event management controls for administrators', () => {
    createSession('admin')
    renderAdminPage()

    expect(
      screen.getByRole('heading', { name: /manage events/i }),
    ).toBeInTheDocument()

    expect(
      screen.getByRole('button', { name: /create event/i }),
    ).toBeInTheDocument()
  })

  it('redirects unauthenticated users to login', () => {
    renderAdminPage()

    expect(
      screen.getByRole('heading', { name: /welcome to evently/i }),
    ).toBeInTheDocument()

    expect(
      screen.queryByRole('heading', { name: /manage events/i }),
    ).not.toBeInTheDocument()
  })

  it('prevents normal users from accessing admin controls', () => {
    createSession('user')
    renderAdminPage()

    expect(
      screen.getByRole('heading', { name: /explore events/i }),
    ).toBeInTheDocument()

    expect(
      screen.queryByRole('button', { name: /create event/i }),
    ).not.toBeInTheDocument()
  })
})