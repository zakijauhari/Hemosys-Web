// @vitest-environment jsdom

import { cleanup, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it } from 'vitest'
import { LandingPage } from '../../src/pages/LandingPage'

afterEach(cleanup)

function renderPage() {
  return render(
    <MemoryRouter>
      <LandingPage />
    </MemoryRouter>,
  )
}

describe('LandingPage', () => {
  it('menampilkan fitur V2 yang sudah tersedia tanpa teks pengembangan', () => {
    renderPage()
    const text = document.body.textContent ?? ''
    expect(text).toMatch(/Sistem Informasi Skrining Anemia Remaja Putri/)
    expect(text).toMatch(/Skrining awal 30 pertanyaan/)
    expect(text).toMatch(/Faktor yang perlu diperhatikan/)
    expect(text).toMatch(/Edukasi & anjuran tindak lanjut/)
    expect(text).toMatch(/Riwayat skrining/)
    expect(text).toMatch(/Checklist Tablet Tambah Darah \(TTD\)/)
    expect(text).toMatch(/Materi edukasi/)
    expect(text).toMatch(/bukan diagnosis/i)
    expect(text).not.toMatch(/dalam pengembangan/i)
    expect(text).not.toMatch(/placeholder/i)
    expect(text).not.toMatch(/pratinjau/i)
    expect(text).not.toMatch(/penjelasan AI/i)
  })

  it('memiliki CTA ke halaman yang tersedia', () => {
    renderPage()
    const hrefs = screen
      .getAllByRole('link')
      .map((link) => link.getAttribute('href'))
    expect(hrefs).toContain('/register')
    expect(hrefs).toContain('/login')
    expect(hrefs).toContain('/education')
  })
})