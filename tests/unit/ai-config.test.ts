import { describe, expect, it } from 'vitest'
import { readTokenHarborConfig } from '../../functions/api/ai/_lib/config'

const validEnv = {
  TOKENHARBOR_API_KEY: 'uji-key',
  TOKENHARBOR_BASE_URL: 'https://tokenharbor.contoh.test/v1',
  TOKENHARBOR_MODEL: 'model-uji',
}

describe('readTokenHarborConfig', () => {
  it('melaporkan semua nilai yang hilang tanpa membocorkan key', () => {
    const result = readTokenHarborConfig({})
    expect(result.ok).toBe(false)
    if (!result.ok) {
      expect(result.missing).toEqual([
        'TOKENHARBOR_API_KEY',
        'TOKENHARBOR_BASE_URL',
        'TOKENHARBOR_MODEL',
      ])
      expect(JSON.stringify(result)).not.toContain('uji-key')
    }
  })

  it('menerima konfigurasi https dan timeout default', () => {
    const result = readTokenHarborConfig(validEnv)
    expect(result.ok).toBe(true)
    if (result.ok) {
      expect(result.config.timeoutMs).toBe(8000)
      expect(result.config.model).toBe('model-uji')
    }
  })

  it('menerima timeout kustom yang valid', () => {
    const result = readTokenHarborConfig({
      ...validEnv,
      TOKENHARBOR_TIMEOUT_MS: '5000',
    })
    expect(result.ok).toBe(true)
    if (result.ok) expect(result.config.timeoutMs).toBe(5000)
  })

  it('menolak base URL non-https', () => {
    const result = readTokenHarborConfig({
      ...validEnv,
      TOKENHARBOR_BASE_URL: 'http://tokenharbor.contoh.test/v1',
    })
    expect(result.ok).toBe(false)
  })

  it('menolak timeout di luar batas', () => {
    for (const timeout of ['0', '999', '30001', 'abc']) {
      const result = readTokenHarborConfig({
        ...validEnv,
        TOKENHARBOR_TIMEOUT_MS: timeout,
      })
      expect(result.ok).toBe(false)
    }
  })
})