import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, it, expect } from 'vitest'
import App from '../App'

describe('Admin Dashboard', () => {
  it('displays event management controls', () => {
    render(
      <MemoryRouter initialEntries={['/admin']}>
        <App />
      </MemoryRouter>,
    )

    expect(
      screen.getByRole('heading', { name: /manage events/i }),
    ).toBeInTheDocument()

    expect(
      screen.getByRole('button', { name: /create event/i }),
    ).toBeInTheDocument()
  })
})