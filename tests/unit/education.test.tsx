// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, describe, expect, it } from 'vitest'
import {
  educationArticles,
  educationCategories,
  educationReferences,
} from '../../src/features/education/content'
import {
  getArticleBySlug,
  getReadingMinutes,
  getRelatedArticles,
} from '../../src/features/education/helpers'
import { EducationArticlePage } from '../../src/pages/EducationArticlePage'
import { EducationPage } from '../../src/pages/EducationPage'

function renderEducationPage() {
  return render(
    <MemoryRouter initialEntries={['/education']}>
      <EducationPage />
    </MemoryRouter>,
  )
}

function renderArticlePage(slug: string) {
  return render(
    <MemoryRouter initialEntries={[`/education/${slug}`]}>
      <Routes>
        <Route path="/education/:slug" element={<EducationArticlePage />} />
      </Routes>
    </MemoryRouter>,
  )
}

afterEach(() => {
  cleanup()
})

describe('konten edukasi', () => {
  it('menyediakan lima artikel dengan slug unik', () => {
    expect(educationArticles).toHaveLength(5)
    expect(new Set(educationArticles.map((article) => article.slug)).size).toBe(
      5,
    )
    for (const article of educationArticles) {
      expect(article.slug).toMatch(/^[a-z0-9-]+$/)
      expect(article.title.length).toBeGreaterThan(10)
      expect(article.summary.length).toBeGreaterThan(30)
    }
  })

  it('mencakup semua kategori yang ditampilkan', () => {
    const categoryIds = educationCategories.map((category) => category.id)
    expect(new Set(educationArticles.map((article) => article.category))).toEqual(
      new Set(categoryIds),
    )
  })

  it('mencantumkan sumber yang lengkap dan dapat ditelusuri', () => {
    for (const article of educationArticles) {
      expect(article.referenceIds.length).toBeGreaterThanOrEqual(2)
      for (const id of article.referenceIds) {
        const reference = educationReferences[id]
        expect(reference.title.length).toBeGreaterThan(5)
        expect(reference.publisher.length).toBeGreaterThan(3)
        expect(reference.date.length).toBeGreaterThan(3)
        expect(reference.accessed).toBe('15 Desember 2026')
        expect(reference.url).toMatch(/^https:\/\//)
      }
    }
  })

  it('menghitung waktu baca yang wajar', () => {
    for (const article of educationArticles) {
      const minutes = getReadingMinutes(article)
      expect(minutes).toBeGreaterThanOrEqual(2)
      expect(minutes).toBeLessThanOrEqual(10)
    }
  })

  it('tidak memuat HTML mentah yang perlu disisipkan secara tidak aman', () => {
    expect(JSON.stringify(educationArticles)).not.toMatch(/<\/?[a-z][^>]*>/i)
  })

  it('mengembalikan artikel terkait tanpa duplikasi', () => {
    const article = getArticleBySlug('mengenal-anemia')
    expect(article).toBeDefined()
    if (!article) return

    const related = getRelatedArticles(article)
    expect(related).toHaveLength(2)
    expect(related.map((item) => item.slug)).not.toContain(article.slug)
    expect(new Set(related.map((item) => item.slug)).size).toBe(related.length)
  })

  it('menangani slug yang tidak dikenal', () => {
    expect(getArticleBySlug('tidak-ada')).toBeUndefined()
    expect(getArticleBySlug(undefined)).toBeUndefined()
  })
})

describe('halaman pusat edukasi', () => {
  it('menampilkan semua artikel dan memfilter berdasarkan kategori', () => {
    renderEducationPage()

    expect(screen.getAllByRole('heading', { level: 3 })).toHaveLength(5)

    fireEvent.click(screen.getByRole('button', { name: 'TTD' }))

    expect(screen.getAllByRole('heading', { level: 3 })).toHaveLength(1)
    expect(
      screen.getByRole('heading', {
        level: 3,
        name: /Tablet Tambah Darah/,
      }),
    ).toBeTruthy()
    expect(screen.getByRole('status').textContent).toContain(
      '1 artikel ditampilkan',
    )

    fireEvent.click(screen.getByRole('button', { name: 'Semua' }))
    expect(screen.getAllByRole('heading', { level: 3 })).toHaveLength(5)
  })

  it('menjaga tautan skrining tetap tersedia', () => {
    renderEducationPage()

    expect(
      screen.getByRole('link', { name: 'Mulai skrining' }).getAttribute('href'),
    ).toBe('/screening')
  })
})

describe('halaman artikel edukasi', () => {
  it('menampilkan isi, sumber, dan FAQ', () => {
    renderArticlePage('mengenal-anemia')

    expect(
      screen.getByRole('heading', {
        level: 1,
        name: 'Mengenal Anemia: Kenapa Tubuh Bisa Mudah Lelah?',
      }),
    ).toBeTruthy()
    expect(screen.getByText('Sumber dan bacaan lanjutan')).toBeTruthy()
    expect(
      screen.getByText('Apakah merasa lelah berarti saya anemia?'),
    ).toBeTruthy()

    const source = screen.getByRole('link', { name: /Anaemia/ })
    expect(source.getAttribute('href')).toBe(
      'https://www.who.int/news-room/fact-sheets/detail/anaemia',
    )
    expect(source.getAttribute('target')).toBe('_blank')
    expect(source.getAttribute('rel')).toBe('noreferrer')
    expect(
      screen.getByRole('link', { name: 'Mulai skrining' }).getAttribute('href'),
    ).toBe('/screening')
  })

  it('menampilkan halaman yang ramah untuk slug tidak dikenal', () => {
    renderArticlePage('tidak-ada')

    expect(
      screen.getByRole('heading', { level: 1, name: 'Artikel tidak ditemukan' }),
    ).toBeTruthy()
    expect(
      screen.getByRole('link', { name: 'Kembali ke pusat edukasi' }),
    ).toBeTruthy()
  })
})
