import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'

import RegisterPage from './RegisterPage'
import { AuthProvider } from '../auth/AuthProvider'
import { apiRequest } from '../services/api'

vi.mock('../services/api', () => ({
  apiRequest: vi.fn(),
}))

// Render registration with authentication context and routing.
function renderRegisterPage() {
  return render(
    <AuthProvider>
      <MemoryRouter initialEntries={['/register']}>
        <Routes>
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/login" element={<h1>Login Page</h1>} />
        </Routes>
      </MemoryRouter>
    </AuthProvider>,
  )
}

// Fill and submit a valid registration form.
async function submitRegistrationForm() {
  const user = userEvent.setup()

  await user.type(
    screen.getByLabelText(/full name/i),
    'Test User',
  )

  await user.type(
    screen.getByLabelText(/email address/i),
    'test@example.com',
  )

  await user.type(
    screen.getByLabelText(/^password$/i),
    'Password123',
  )

  await user.click(
    screen.getByRole('button', { name: /create account/i }),
  )
}

beforeEach(() => {
  sessionStorage.clear()
  vi.mocked(apiRequest).mockReset()
})

describe('RegisterPage', () => {
  it('displays an enabled registration form', () => {
    renderRegisterPage()

    expect(screen.getByLabelText(/full name/i))
      .toBeRequired()

    expect(screen.getByLabelText(/email address/i))
      .toBeRequired()

    expect(screen.getByLabelText(/^password$/i))
      .toHaveAttribute('minlength', '8')

    expect(
      screen.getByRole('button', { name: /create account/i }),
    ).toBeEnabled()
  })

  it('registers a user and redirects to the login page', async () => {
    vi.mocked(apiRequest).mockResolvedValue({
      message: 'Registration successful',
    })

    renderRegisterPage()
    await submitRegistrationForm()

    expect(apiRequest).toHaveBeenCalledWith('/auth/register', {
      method: 'POST',
      body: {
        name: 'Test User',
        email: 'test@example.com',
        password: 'Password123',
      },
    })

    expect(
      await screen.findByRole('heading', { name: 'Login Page' }),
    ).toBeInTheDocument()

    // Registration must not create an authenticated session.
    expect(sessionStorage.getItem('evently.session')).toBeNull()
  })

  it('displays duplicate email errors without redirecting', async () => {
    vi.mocked(apiRequest).mockRejectedValue(
      new Error('Email is already registered'),
    )

    renderRegisterPage()
    await submitRegistrationForm()

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Email is already registered',
    )

    expect(
      screen.queryByRole('heading', { name: 'Login Page' }),
    ).not.toBeInTheDocument()

    expect(
      screen.getByRole('button', { name: /create account/i }),
    ).toBeEnabled()
  })
})