// @vitest-environment jsdom

import { cleanup, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it } from 'vitest'
import { PrivacyPage } from '../../src/pages/PrivacyPage'
import { PRIVACY_NOTICE_VERSION } from '../../src/features/privacy/constants'

afterEach(cleanup)

describe('PrivacyPage', () => {
  it('menampilkan notis privasi draft dan versinya', () => {
    render(
      <MemoryRouter>
        <PrivacyPage />
      </MemoryRouter>,
    )
    expect(
      screen.getByRole('heading', {
        name: 'Kebijakan Privasi SIRANI',
        level: 1,
      }),
    ).toBeTruthy()
    expect(screen.getByText(PRIVACY_NOTICE_VERSION)).toBeTruthy()
    expect(screen.getByText(/Draft untuk peninjauan/i)).toBeTruthy()
  })

  it('menyebut data kesehatan, AI terpisah, dan gap persetujuan wali', () => {
    render(
      <MemoryRouter>
        <PrivacyPage />
      </MemoryRouter>,
    )
    expect(screen.getAllByText(/persetujuan wali/i).length).toBeGreaterThan(0)
    expect(screen.getByText(/sudah terlabel/i)).toBeTruthy()
    expect(screen.getByText(/TokenHarbor/)).toBeTruthy()
    expect(screen.getByText(/Bukan klaim kepatuhan/i)).toBeTruthy()
  })
})