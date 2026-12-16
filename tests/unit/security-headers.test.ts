import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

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

describe('public/_headers', () => {
  const source = read('public/_headers')

  it('ada dan memasang header keamanan di root', () => {
    expect(source).not.toBeNull()
    const headers = parseHeaderBlock(source as string, '/*')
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
    const headers = parseHeaderBlock(source as string, '/*')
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