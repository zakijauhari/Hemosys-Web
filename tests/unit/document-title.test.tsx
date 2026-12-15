// @vitest-environment jsdom

import { cleanup, render } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { useDocumentTitle } from '../../src/hooks/useDocumentTitle'

function TitleProbe({
  title,
  description,
}: {
  title: string
  description?: string
}) {
  useDocumentTitle(title, description)
  return null
}

function metaContent(selector: string) {
  return document.head.querySelector(selector)?.getAttribute('content')
}

beforeEach(() => {
  document.head.innerHTML = `
    <meta name="description" content="Deskripsi bawaan" />
    <meta property="og:title" content="HEMOSYS" />
    <meta property="og:description" content="Deskripsi bawaan" />
  `
})

afterEach(() => {
  cleanup()
})

describe('useDocumentTitle', () => {
  it('memperbarui judul dan metadata lalu mengembalikannya saat unmount', () => {
    const { rerender, unmount } = render(
      <TitleProbe title="Edukasi — HEMOSYS" description="Deskripsi edukasi" />,
    )

    expect(document.title).toBe('Edukasi — HEMOSYS')
    expect(metaContent('meta[name="description"]')).toBe('Deskripsi edukasi')
    expect(metaContent('meta[property="og:title"]')).toBe(
      'Edukasi — HEMOSYS',
    )
    expect(metaContent('meta[property="og:description"]')).toBe(
      'Deskripsi edukasi',
    )

    rerender(<TitleProbe title="Masuk — HEMOSYS" />)

    expect(document.title).toBe('Masuk — HEMOSYS')
    expect(metaContent('meta[name="description"]')).toBe('Deskripsi bawaan')
    expect(metaContent('meta[property="og:title"]')).toBe('HEMOSYS')
    expect(metaContent('meta[property="og:description"]')).toBe(
      'Deskripsi bawaan',
    )

    unmount()
  })
})
