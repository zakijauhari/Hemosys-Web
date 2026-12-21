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
      expect([10, 60]).toContain(policy.periodSeconds)
      expect(['ip', 'user']).toContain(policy.scope)
    }
  })
})

interface SidecarRateLimitConfig {
  name: string
  namespace_id: string
  simple: { limit: number; period: number }
}

describe('konfigurasi sidecar sirani-rate-limiter', () => {
  const config = JSON.parse(
    readFileSync(
      join(root, 'workers/sirani-rate-limiter/wrangler.jsonc'),
      'utf8',
    ),
  ) as {
    name: string
    main: string
    workers_dev: boolean
    preview_urls: boolean
    routes?: unknown
    route?: unknown
    ratelimits: SidecarRateLimitConfig[]
  }

  it('tidak mengekspos route publik', () => {
    expect(config.name).toBe('sirani-rate-limiter')
    expect(config.main).toBe('src/index.ts')
    expect(config.workers_dev).toBe(false)
    expect(config.preview_urls).toBe(false)
    expect(config.routes).toBeUndefined()
    expect(config.route).toBeUndefined()
  })

  it('mendeklarasikan enam binding unik sesuai kebijakan bersama', () => {
    expect(config.ratelimits).toHaveLength(6)
    const names = config.ratelimits.map((binding) => binding.name)
    expect(new Set(names).size).toBe(names.length)
    expect(names.sort()).toEqual(
      Object.values(RATE_LIMIT_POLICIES)
        .map((policy) => policy.bindingName)
        .sort(),
    )

    const namespaceIds = config.ratelimits.map(
      (binding) => binding.namespace_id,
    )
    expect(namespaceIds.every((id) => /^\d+$/.test(id))).toBe(true)
    expect(new Set(namespaceIds).size).toBe(namespaceIds.length)

    for (const category of Object.keys(
      RATE_LIMIT_POLICIES,
    ) as RateLimitCategory[]) {
      const policy = RATE_LIMIT_POLICIES[category]
      const binding = config.ratelimits.find(
        (entry) => entry.name === policy.bindingName,
      )
      expect(binding?.simple).toEqual({
        limit: policy.limit,
        period: policy.periodSeconds,
      })
    }
    const deletion = config.ratelimits.find(
      (entry) => entry.name === 'RATE_LIMIT_DELETION',
    )
    expect(deletion?.simple).toEqual({ limit: 5, period: 60 })
  })
})

interface PagesServiceBinding {
  binding: string
  service: string
}

interface PagesConfig {
  name: string
  pages_build_output_dir: string
  ratelimits?: unknown
  services?: unknown
  env?: {
    preview?: {
      services?: PagesServiceBinding[]
    }
    production?: {
      services?: unknown
      ratelimits?: unknown
    }
  }
}

describe('kompatibilitas Wrangler/Pages', () => {
  const config = JSON.parse(
    readFileSync(join(root, 'wrangler.jsonc'), 'utf8'),
  ) as PagesConfig

  it('tidak mendeklarasikan ratelimits pada config Pages', () => {
    // Wrangler 4.86.0: `ratelimits` tidak ada di supportedPagesConfigFields,
    // sehingga menambahkannya ke config Pages akan ditolak validator.
    expect(config.pages_build_output_dir).toBe('./dist')
    expect(config.ratelimits).toBeUndefined()
    expect(config.env?.production?.ratelimits).toBeUndefined()
  })

  it('hanya memasang Service Binding rate limiter di Preview', () => {
    expect(config.name).toBe('hemosys-web')
    expect(config.services).toBeUndefined()
    expect(config.env?.production?.services).toBeUndefined()
    expect(config.env?.preview?.services).toEqual([
      {
        binding: 'RATE_LIMIT_SERVICE',
        service: 'sirani-rate-limiter',
      },
    ])
  })
})
