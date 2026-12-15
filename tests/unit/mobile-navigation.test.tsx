// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { PublicHeader } from '../../src/components/layout/PublicHeader'

vi.mock('../../src/features/auth/auth-context', () => ({
  useAuth: () => ({ status: 'unauthenticated', user: null }),
}))

afterEach(() => {
  cleanup()
})

describe('navigasi seluler', () => {
  it('menutup menu dengan Escape dan mengembalikan fokus ke tombol menu', () => {
    render(
      <MemoryRouter>
        <PublicHeader />
      </MemoryRouter>,
    )

    const trigger = screen.getByRole('button', { name: 'Buka menu navigasi' })
    fireEvent.click(trigger)

    expect(trigger.getAttribute('aria-expanded')).toBe('true')

    fireEvent.keyDown(window, { key: 'Escape' })

    expect(trigger.getAttribute('aria-expanded')).toBe('false')
    expect(document.activeElement).toBe(trigger)
  })
})
