// @vitest-environment jsdom

import { cleanup, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it } from 'vitest'
import { appNavigation } from '../../src/app/navigation'
import { NavLinks } from '../../src/components/layout/NavLinks'

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <NavLinks items={appNavigation} />
    </MemoryRouter>,
  )
}

function currentPage(name: string): string | null {
  return screen.getByRole('link', { name }).getAttribute('aria-current')
}

afterEach(() => {
  cleanup()
})

describe('navigasi aplikasi', () => {
  it('memuat enam tujuan termasuk edukasi dan checklist TTD', () => {
    expect(appNavigation.map((item) => item.label)).toEqual([
      'Dashboard',
      'Skrining',
      'Riwayat Skrining',
      'Checklist TTD',
      'Edukasi',
      'Profil',
    ])
  })

  it('menandai Checklist TTD pada halaman /ttd', () => {
    renderAt('/ttd')

    expect(currentPage('Checklist TTD')).toBe('page')
    expect(currentPage('Edukasi')).toBeNull()
  })

  it('menandai Skrining hanya pada halaman kuesioner', () => {
    renderAt('/screening')

    expect(currentPage('Skrining')).toBe('page')
    expect(currentPage('Riwayat Skrining')).toBeNull()
    expect(currentPage('Dashboard')).toBeNull()
  })

  it('menandai Riwayat Skrining pada daftar dan detail', () => {
    renderAt('/screening/history')

    expect(currentPage('Riwayat Skrining')).toBe('page')
    expect(currentPage('Skrining')).toBeNull()

    cleanup()
    renderAt('/screening/history/00000000-0000-4000-8000-0000000000aa')

    expect(currentPage('Riwayat Skrining')).toBe('page')
    expect(currentPage('Skrining')).toBeNull()
  })

  it('menandai Dashboard dan Profil secara eksklusif', () => {
    renderAt('/dashboard')
    expect(currentPage('Dashboard')).toBe('page')
    expect(currentPage('Profil')).toBeNull()

    cleanup()
    renderAt('/profile')
    expect(currentPage('Profil')).toBe('page')
    expect(currentPage('Dashboard')).toBeNull()
  })

  it('menandai Edukasi pada pusat edukasi dan artikel', () => {
    renderAt('/education')
    expect(currentPage('Edukasi')).toBe('page')
    expect(currentPage('Skrining')).toBeNull()

    cleanup()
    renderAt('/education/mengenal-anemia')
    expect(currentPage('Edukasi')).toBe('page')
    expect(currentPage('Skrining')).toBeNull()
  })
})
