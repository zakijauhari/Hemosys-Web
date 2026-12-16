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

// Cloudflare Pages sudah punya SPA fallback bawaan: path tanpa aset/404.html
// dilayani root index.html. Catch-all `/* /index.html 200` ditolak Cloudflare
// sebagai infinite loop karena source `/*` juga mencocokkan `/index.html`.
describe('Cloudflare Pages SPA fallback', () => {
  it('tidak memakai catch-all _redirects ke /index.html', () => {
    const source = read('public/_redirects')
    if (source === null) return
    for (const rule of activeRules(source)) {
      expect(rule).not.toContain('/index.html')
    }
  })

  it('mengandalkan fallback bawaan: index.html root tanpa 404.html root', () => {
    const dist = join(root, 'dist')
    if (!existsSync(dist)) return
    expect(existsSync(join(dist, 'index.html'))).toBe(true)
    expect(existsSync(join(dist, '404.html'))).toBe(false)
    expect(existsSync(join(dist, '_redirects'))).toBe(false)
  })

  it('menyediakan catch-all /api agar API tidak jatuh ke index.html', () => {
    expect(read('functions/api/[[path]].ts')).not.toBeNull()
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