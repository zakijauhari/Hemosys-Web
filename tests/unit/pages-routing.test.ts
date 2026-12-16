import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const root = process.cwd()

function read(relativePath: string): string | null {
  const path = join(root, relativePath)
  return existsSync(path) ? readFileSync(path, 'utf8') : null
}

function activeRules(text: string): string[] {
  return text
    .split(/\r?\n/)
    .map((line) => line.trim().replace(/\s+/g, ' '))
    .filter((line) => line && !line.startsWith('#'))
}

describe('Cloudflare Pages SPA fallback', () => {
  const source = read('public/_redirects')

  it('memuat fallback ke index.html untuk React Router', () => {
    expect(source).not.toBeNull()
    expect(activeRules(source as string)).toEqual(['/* /index.html 200'])
  })

  it('tidak menambahkan aturan yang menutupi /api', () => {
    const rules = activeRules(source as string)
    for (const rule of rules) {
      expect(rule.startsWith('/api')).toBe(false)
    }
  })

  it('disalin ke hasil build bila dist tersedia', () => {
    const built = read('dist/_redirects')
    if (built === null) return
    expect(built).toContain('/index.html')
  })
})

describe('konfigurasi Pages', () => {
  it('memakai dist sebagai output dan bukan Worker main', () => {
    const config = read('wrangler.jsonc')
    expect(config).not.toBeNull()
    expect(config as string).toContain('"pages_build_output_dir": "./dist"')
    expect(config as string).not.toMatch(/"main"\s*:/)
    expect(config as string).not.toMatch(/"ratelimits"\s*:/)
  })
})