// @vitest-environment jsdom

import { cleanup, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it } from 'vitest'
import { PrivacyPage } from '../../src/pages/PrivacyPage'
import { PRIVACY_NOTICE_VERSION } from '../../src/features/privacy/constants'

afterEach(cleanup)

describe('PrivacyPage', () => {
  it('menampilkan privacy notice v2 tanpa placeholder internal', () => {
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
    expect(screen.getAllByText(PRIVACY_NOTICE_VERSION).length).toBeGreaterThan(0)
    expect(screen.getAllByText(/Privacy Notice v2/i).length).toBeGreaterThan(0)
    expect(PRIVACY_NOTICE_VERSION).toBe('sirani-privacy-2026-12-v2')
    expect(screen.queryByText(/DRAFT \/ READY FOR REVIEW/i)).toBeNull()
    expect(document.body.textContent).not.toMatch(/PERLU KEPUTUSAN PEMILIK/)
    expect(document.body.textContent).not.toMatch(/belum disetujui hukum/i)
  })

  it('memuat pihak ketiga, persetujuan, hak, anak/wali, dan batas diagnosis', () => {
    render(
      <MemoryRouter>
        <PrivacyPage />
      </MemoryRouter>,
    )
    expect(screen.getAllByText(/Supabase/).length).toBeGreaterThan(0)
    expect(screen.getAllByText(/Cloudflare/).length).toBeGreaterThan(0)
    expect(screen.getAllByText(/TokenHarbor/).length).toBeGreaterThan(0)
    expect(
      screen.getAllByText(/belum tersedia pada versi notice ini/i).length,
    ).toBeGreaterThan(0)
    expect(
      screen.getAllByText(/Persetujuan penjelasan AI \(opsional\)/).length,
    ).toBeGreaterThan(0)
    expect(screen.getAllByText(/persetujuan orang tua\/wali/i).length).toBeGreaterThan(0)
    expect(screen.getAllByText(/HAPUS AKUN/).length).toBeGreaterThan(0)
    expect(screen.getAllByText(/bukan diagnosis/i).length).toBeGreaterThan(0)
    expect(screen.getAllByText(/dinonaktifkan/i).length).toBeGreaterThan(0)
  })
})