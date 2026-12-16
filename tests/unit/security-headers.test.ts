import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { connectSources, renderHeaders } from '../../src/lib/security/csp'
import { HEADERS_TEMPLATE } from '../../src/lib/security/headers-template'

const root = process.cwd()

function read(relativePath: string): string | null {
  const path = join(root, relativePath)
  return existsSync(path) ? readFileSync(path, 'utf8') : null
}

function parseHeaderBlock(text: string, blockPath: string): Map<string, string> {
  const lines = text.split(/\r?\n/)
  const headers = new Map<string, string>()
  let active = false
  for (const line of lines) {
    const trimmed = line.trim()
    if (trimmed === blockPath) {
      active = true
      continue
    }
    if (active && trimmed.endsWith('*') && /^\S+\*$/.test(trimmed)) break
    if (active && /^\/\S+$/.test(trimmed)) break
    if (!active) continue
    const index = line.indexOf(':')
    if (index === -1) continue
    const name = line.slice(0, index).trim().toLowerCase()
    const value = line.slice(index + 1).trim()
    if (name) headers.set(name, value)
  }
  return headers
}

function cspDirectives(csp: string): Map<string, string> {
  const directives = new Map<string, string>()
  for (const part of csp.split(';')) {
    const [name, ...tokens] = part.trim().split(/\s+/)
    if (name) directives.set(name.toLowerCase(), tokens.join(' '))
  }
  return directives
}

describe('template _headers', () => {
  const source = HEADERS_TEMPLATE

  it('ada dan memasang header keamanan di root', () => {
    const headers = parseHeaderBlock(source, '/*')
    expect(headers.get('x-content-type-options')).toBe('nosniff')
    expect(headers.get('x-frame-options')).toBe('DENY')
    expect(headers.get('referrer-policy')).toBe(
      'strict-origin-when-cross-origin',
    )
    expect(headers.get('strict-transport-security')).toMatch(/max-age=\d{6,}/)
    expect(headers.get('permissions-policy')).toContain('camera=()')
    expect(headers.get('permissions-policy')).toContain('microphone=()')
    expect(headers.get('content-security-policy')).toBeTruthy()
  })

  it('CSP membatasi sumber dan kompatibel dengan aplikasi', () => {
    const headers = parseHeaderBlock(source, '/*')
    const csp = headers.get('content-security-policy') as string
    const directives = cspDirectives(csp)

    expect(directives.get('default-src')).toBe("'self'")
    expect(directives.get('base-uri')).toBe("'self'")
    expect(directives.get('object-src')).toBe("'none'")
    expect(directives.get('frame-ancestors')).toBe("'none'")
    expect(directives.get('form-action')).toBe("'self'")

    // Vite menghasilkan skrip eksternal; jangan izinkan inline/eval untuk script.
    const scriptSrc = directives.get('script-src') as string
    expect(scriptSrc).toBe("'self'")
    expect(scriptSrc).not.toContain('unsafe-inline')
    expect(scriptSrc).not.toContain('unsafe-eval')

    // React memakai atribut style inline (mis. lebar progress), jadi style-src
    // perlu 'unsafe-inline'. Ini didokumentasikan di docs/SECURITY.md.
    const styleSrc = directives.get('style-src') as string
    expect(styleSrc).toContain("'self'")
    expect(styleSrc).toContain("'unsafe-inline'")

    // Aplikasi memanggil Supabase Auth lewat fetch/WebSocket.
    const connectSrc = directives.get('connect-src') as string
    expect(connectSrc).toContain('https://*.supabase.co')
    expect(connectSrc).toContain("'self'")

    const imgSrc = directives.get('img-src') as string
    expect(imgSrc).toContain("'self'")
  })

  it('disalin ke hasil build bila dist tersedia', () => {
    const built = read('dist/_headers')
    if (built === null) return
    expect(built).toContain('Content-Security-Policy')
    expect(built).toContain('X-Content-Type-Options: nosniff')
  })
})

describe('CSP connect-src per environment', () => {
  const template = HEADERS_TEMPLATE

  it('memakai origin Supabase sebenarnya, bukan wildcard', () => {
    const rendered = renderHeaders(template, {
      supabaseUrl: 'https://abcd.supabase.co',
    })
    expect(rendered).toContain(
      "connect-src 'self' https://abcd.supabase.co wss://abcd.supabase.co",
    )
    expect(rendered).not.toContain('*.supabase.co')
  })

  it('mendukung custom/self-hosted Supabase domain', () => {
    const rendered = renderHeaders(template, {
      supabaseUrl: 'https://api.contoh.org',
    })
    expect(rendered).toContain('https://api.contoh.org')
    expect(rendered).toContain('wss://api.contoh.org')
    expect(rendered).not.toContain('*.supabase.co')
  })

  it('fallback wildcard bila URL tidak tersedia atau tidak valid', () => {
    expect(connectSources({})).toContain('https://*.supabase.co')
    expect(connectSources({ supabaseUrl: 'bukan-url' })).toContain(
      'https://*.supabase.co',
    )
    expect(connectSources({ supabaseUrl: 'ftp://contoh.org' })).toContain(
      'https://*.supabase.co',
    )
  })

  it('menambahkan origin ekstra dan menolak sumber tidak aman', () => {
    const sources = connectSources({
      extraConnectSrc:
        'https://api.contoh.org, javascript:alert(1), https://user:pass@x.test, wss://ws.contoh.org',
    })
    expect(sources).toContain('https://api.contoh.org')
    expect(sources).toContain('wss://ws.contoh.org')
    expect(sources.join(' ')).not.toContain('javascript:')
    expect(sources.join(' ')).not.toContain('user:pass')
  })

  it('hanya mengganti connect-src, header lain utuh', () => {
    const rendered = renderHeaders(template, {
      supabaseUrl: 'https://abcd.supabase.co',
    })
    expect(rendered).toContain('Strict-Transport-Security')
    expect(rendered).toContain('X-Frame-Options: DENY')
    expect(rendered).toContain("script-src 'self'")
  })
})

describe('kompatibilitas CSP dengan build', () => {
  it('tidak ada skrip inline atau handler inline di index.html', () => {
    for (const candidate of ['index.html', 'dist/index.html']) {
      const html = read(candidate)
      if (html === null) continue
      const inlineHandlers = html.match(/\son[a-z]+\s*=/gi) ?? []
      expect(inlineHandlers).toEqual([])
      const scriptTags = html.match(/<script\b[^>]*>[\s\S]*?<\/script>/gi) ?? []
      for (const tag of scriptTags) {
        expect(tag).toMatch(/\bsrc=/)
        const body = tag.replace(/^<script\b[^>]*>/i, '').replace(/<\/script>$/i, '')
        expect(body.trim()).toBe('')
      }
    }
  })
})