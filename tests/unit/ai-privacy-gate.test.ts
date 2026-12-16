import { describe, expect, it } from 'vitest'
import {
  AI_EXPLANATION_CONSENT_PURPOSE,
  createPrivacyGate,
} from '../../functions/api/ai/_lib/privacy-gate'

describe('createPrivacyGate', () => {
  it('fail-closed secara default (tanpa sumber persetujuan)', () => {
    expect(createPrivacyGate()()).toBe(false)
  })

  it('menolak bila hanya mengembalikan selain true', () => {
    expect(createPrivacyGate({ hasConsent: () => false })()).toBe(false)
  })

  it('mengizinkan hanya bila pemeriksaan persetujuan mengembalikan true', () => {
    expect(createPrivacyGate({ hasConsent: () => true })()).toBe(true)
  })

  it('menolak bila pemeriksaan persetujuan melempar error', () => {
    expect(
      createPrivacyGate({
        hasConsent: () => {
          throw new Error('gagal membaca consent')
        },
      })(),
    ).toBe(false)
  })

  it('memakai purpose persetujuan AI yang eksplisit', () => {
    expect(AI_EXPLANATION_CONSENT_PURPOSE).toBe('ai_explanation')
  })
})
