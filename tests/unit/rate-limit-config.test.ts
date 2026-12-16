import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import {
  RATE_LIMIT_POLICIES,
  type RateLimitCategory,
} from '../../functions/api/_lib/rate-limit'

const root = process.cwd()

describe('konsistensi kebijakan rate limit', () => {
  it('setiap kategori punya binding unik dan nilai valid', () => {
    const categories = Object.keys(RATE_LIMIT_POLICIES) as RateLimitCategory[]
    expect(categories.sort()).toEqual(
      [
        'ai_explanation',
        'auth',
        'consent',
        'deletion',
        'screening_submit',
        'ttd_write',
      ].sort(),
    )

    const bindingNames = categories.map(
      (category) => RATE_LIMIT_POLICIES[category].bindingName,
    )
    expect(new Set(bindingNames).size).toBe(bindingNames.length)
    for (const name of bindingNames) {
      expect(name).toMatch(/^RATE_LIMIT(_[A-Z]+)?$/)
    }

    for (const category of categories) {
      const policy = RATE_LIMIT_POLICIES[category]
      expect(policy.limit).toBeGreaterThan(0)
      expect(policy.periodSeconds).toBeGreaterThan(0)
      expect(['ip', 'user']).toContain(policy.scope)
    }
  })
})

describe('kompatibilitas Wrangler/Pages', () => {
  it('tidak mendeklarasikan ratelimits pada config Pages', () => {
    const config = readFileSync(join(root, 'wrangler.jsonc'), 'utf8')
    // Wrangler 4.86.0: `ratelimits` tidak ada di supportedPagesConfigFields,
    // sehingga menambahkannya ke config Pages akan ditolak validator.
    expect(config).toContain('pages_build_output_dir')
    expect(config).not.toMatch(/"ratelimits"\s*:/)
  })
})