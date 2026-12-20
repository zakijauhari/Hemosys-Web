// @vitest-environment jsdom

import { cleanup, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'

vi.mock('../../src/features/auth/auth-context', () => ({
  useAuth: () => ({ status: 'unauthenticated' }),
}))

import { SiteFooter } from '../../src/components/layout/SiteFooter'

afterEach(cleanup)

describe('SiteFooter', () => {
  it('menautkan kebijakan privasi tanpa teks draft atau placeholder peluncuran', () => {
    render(
      <MemoryRouter>
        <SiteFooter />
      </MemoryRouter>,
    )

    expect(screen.getAllByRole('link', { name: 'Kebijakan Privasi' }).length).toBeGreaterThan(0)
    const text = document.body.textContent ?? ''
    expect(text).not.toMatch(/draft/i)
    expect(text).not.toMatch(/sebelum peluncuran/i)
    expect(text).not.toMatch(/kontak pengelola ditetapkan/i)
  })
})