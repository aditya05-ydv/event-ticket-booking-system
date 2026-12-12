import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, it, expect } from 'vitest'
import LoginPage from './LoginPage'

describe('LoginPage', () => {
  it('selects SMS as the default login method', () => {
    render(
      <MemoryRouter>
        <LoginPage />
      </MemoryRouter>,
    )

    expect(
      screen.getByRole('button', { name: /SMS/i }),
    ).toHaveAttribute('aria-pressed', 'true')
  })
})