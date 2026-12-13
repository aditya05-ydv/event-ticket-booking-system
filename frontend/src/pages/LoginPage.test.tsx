import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'

import LoginPage from './LoginPage'
import { AuthProvider } from '../auth/AuthProvider'
import { apiRequest } from '../services/api'

vi.mock('../services/api', () => ({
  apiRequest: vi.fn(),
}))

// Render the login page with real authentication state and routing.
function renderLoginPage() {
  return render(
    <AuthProvider>
      <MemoryRouter initialEntries={['/login']}>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/" element={<h1>Events Dashboard</h1>} />
        </Routes>
      </MemoryRouter>
    </AuthProvider>,
  )
}

// Fill the required login fields and submit the form.
async function submitLoginForm() {
  const user = userEvent.setup()

  await user.type(
    screen.getByLabelText(/email address/i),
    'test@example.com',
  )

  await user.type(
    screen.getByLabelText(/password/i),
    'Password123',
  )

  await user.click(
    screen.getByRole('button', { name: /sign in/i }),
  )
}

beforeEach(() => {
  sessionStorage.clear()
  vi.mocked(apiRequest).mockReset()
})

describe('LoginPage', () => {
  it('displays a functional email and password login form', () => {
    renderLoginPage()

    expect(
      screen.getByLabelText(/email address/i),
    ).toBeInTheDocument()

    expect(
      screen.getByLabelText(/password/i),
    ).toBeInTheDocument()

    expect(
      screen.getByRole('button', { name: /sign in/i }),
    ).toBeEnabled()

    expect(
      screen.getByRole('link', { name: /create an account/i }),
    ).toHaveAttribute('href', '/register')

    // Do not advertise unsupported authentication methods.
    expect(
      screen.queryByRole('button', { name: /SMS/i }),
    ).not.toBeInTheDocument()
  })

  it('authenticates the user and redirects to the dashboard', async () => {
    vi.mocked(apiRequest).mockResolvedValue({
      token: 'test-jwt-token',
      user: {
        id: 'user-123',
        name: 'Test User',
        email: 'test@example.com',
        role: 'user',
      },
    })

    renderLoginPage()
    await submitLoginForm()

    expect(apiRequest).toHaveBeenCalledWith('/auth/login', {
      method: 'POST',
      body: {
        email: 'test@example.com',
        password: 'Password123',
      },
    })

    expect(
      await screen.findByRole('heading', {
        name: 'Events Dashboard',
      }),
    ).toBeInTheDocument()

    expect(
      sessionStorage.getItem('evently.session'),
    ).not.toBeNull()
  })

  it('displays authentication errors without redirecting', async () => {
    vi.mocked(apiRequest).mockRejectedValue(
      new Error('Invalid email or password'),
    )

    renderLoginPage()
    await submitLoginForm()

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Invalid email or password',
    )

    expect(
      screen.queryByText('Events Dashboard'),
    ).not.toBeInTheDocument()

    expect(
      sessionStorage.getItem('evently.session'),
    ).toBeNull()

    expect(
      screen.getByRole('button', { name: /sign in/i }),
    ).toBeEnabled()
  })
})