import { describe, expect, it } from 'vitest'
import {
  DEFAULT_PRIMARY_MODEL,
  DEFAULT_SECONDARY_MODEL,
  readAiOrchestratorConfig,
  readTokenHarborConfig,
} from '../../functions/api/ai/_lib/config'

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

describe('readAiOrchestratorConfig', () => {
  it('memakai model default primary dan secondary', () => {
    const result = readAiOrchestratorConfig(validEnv)
    expect(result.ok).toBe(true)
    if (result.ok) {
      expect(result.config.primary.model).toBe('deepseek-v4.1-flash:free')
      expect(result.config.secondary?.model).toBe('mimo-v2.6-flash:free')
      expect(result.config.primary.model).toBe(DEFAULT_PRIMARY_MODEL)
      expect(result.config.secondary?.model).toBe(DEFAULT_SECONDARY_MODEL)
      expect(result.config.enabled).toBe(false)
    }
  })

  it('menghormati override model dan timeout terpisah', () => {
    const result = readAiOrchestratorConfig({
      ...validEnv,
      TOKENHARBOR_PRIMARY_MODEL: 'primary-uji',
      TOKENHARBOR_SECONDARY_MODEL: 'secondary-uji',
      TOKENHARBOR_PRIMARY_TIMEOUT_MS: '12000',
      TOKENHARBOR_SECONDARY_TIMEOUT_MS: '15000',
      AI_EXPLANATION_ENABLED: 'true',
    })
    expect(result.ok).toBe(true)
    if (result.ok) {
      expect(result.config.primary.model).toBe('primary-uji')
      expect(result.config.primary.timeoutMs).toBe(12000)
      expect(result.config.secondary?.model).toBe('secondary-uji')
      expect(result.config.secondary?.timeoutMs).toBe(15000)
      expect(result.config.enabled).toBe(true)
    }
  })

  it('menonaktifkan secondary bila env secondary dikosongkan', () => {
    const result = readAiOrchestratorConfig({
      ...validEnv,
      TOKENHARBOR_SECONDARY_MODEL: '',
    })
    expect(result.ok).toBe(true)
    if (result.ok) expect(result.config.secondary).toBeNull()
  })

  it('menolak timeout orchestrator yang tidak valid', () => {
    for (const timeout of ['0', '999', '30001', 'abc']) {
      const result = readAiOrchestratorConfig({
        ...validEnv,
        TOKENHARBOR_PRIMARY_TIMEOUT_MS: timeout,
      })
      expect(result.ok).toBe(false)
    }
  })
})