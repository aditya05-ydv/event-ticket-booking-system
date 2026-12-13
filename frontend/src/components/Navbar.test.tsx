import { beforeEach, describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'

import Navbar from './Navbar'
import { AuthProvider } from '../auth/AuthProvider'

// Create a test session with the required user role.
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

function renderNavbar() {
  return render(
    <AuthProvider>
      <MemoryRouter>
        <Navbar />
      </MemoryRouter>
    </AuthProvider>,
  )
}

beforeEach(() => {
  sessionStorage.clear()
})

describe('Navbar authentication', () => {
  it('displays the login link for unauthenticated users', () => {
    renderNavbar()

    expect(
      screen.getByRole('link', { name: /^login$/i }),
    ).toHaveAttribute('href', '/login')

    expect(
      screen.queryByRole('button', { name: /logout/i }),
    ).not.toBeInTheDocument()
  })

  it('displays the authenticated user and logout button', () => {
    createSession('user')
    renderNavbar()

    expect(screen.getByText('Test User')).toBeInTheDocument()

    expect(
      screen.getByRole('button', { name: /logout/i }),
    ).toBeInTheDocument()

    expect(
      screen.queryByRole('link', { name: /^login$/i }),
    ).not.toBeInTheDocument()
  })

  it('displays the admin dashboard link for administrators', () => {
    createSession('admin')
    renderNavbar()

    expect(
      screen.getByRole('link', { name: /admin dashboard/i }),
    ).toHaveAttribute('href', '/admin')
  })

  it('hides the admin dashboard link from normal users', () => {
    createSession('user')
    renderNavbar()

    expect(
      screen.queryByRole('link', { name: /admin dashboard/i }),
    ).not.toBeInTheDocument()
  })

  it('clears the authenticated session when the user logs out', async () => {
    createSession('user')
    renderNavbar()

    await userEvent.click(
      screen.getByRole('button', { name: /logout/i }),
    )

    expect(sessionStorage.getItem('evently.session')).toBeNull()

    expect(
      screen.getByRole('link', { name: /^login$/i }),
    ).toBeInTheDocument()

    expect(
      screen.queryByText('Test User'),
    ).not.toBeInTheDocument()
  })
})