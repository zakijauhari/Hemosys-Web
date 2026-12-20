import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import * as screeningsIndex from '../../functions/api/screenings/index'

const root = process.cwd()

function exists(relative: string): boolean {
  return existsSync(join(root, relative))
}

describe('pembersihan V1', () => {
  it('POST /api/screenings (V1) tidak lagi diekspor', () => {
    const exported = screeningsIndex as Record<string, unknown>
    expect(exported.onRequestPost).toBeUndefined()
    expect(typeof exported.onRequestGet).toBe('function')
  })

  it('file implementasi V1 sudah dihapus', () => {
    const removed = [
      'src/features/screening/questionnaire.ts',
      'src/features/screening/validation.ts',
      'src/features/screening/rule-engine.ts',
      'src/features/screening/result-contract.ts',
      'src/features/screening/ScreeningResultView.tsx',
      'src/features/screening/ScreeningExplanationView.tsx',
      'src/features/screening/explanation-display.ts',
      'src/features/screening/api.ts',
      'src/pages/ScreeningPage.tsx',
      'functions/api/ai/_lib/input.ts',
      'functions/api/ai/_lib/output.ts',
      'functions/api/ai/_lib/prompt.ts',
      'functions/api/ai/_lib/semantic-validator.ts',
      'functions/api/ai/_lib/deterministic.ts',
      'functions/api/ai/_lib/orchestrator.ts',
      'functions/api/ai/_lib/run.ts',
      'functions/api/ai/_lib/provider.ts',
      'functions/api/ai/_lib/tokenharbor.ts',
      'functions/api/ai/_lib/types.ts',
      'functions/api/screenings/_lib/result.ts',
    ]
    for (const file of removed) {
      expect(exists(file), `${file} masih ada`).toBe(false)
    }
  })

  it('implementasi V2 tetap tersedia', () => {
    const present = [
      'src/features/screening/v2/questionnaire.ts',
      'src/features/screening/v2/rule-engine.ts',
      'src/features/screening/v2/result-contract.ts',
      'src/features/screening/v2/ScreeningV2ResultView.tsx',
      'src/features/screening/v2/ScreeningV2ExplanationView.tsx',
      'src/pages/ScreeningV2Page.tsx',
      'functions/api/screenings/v2.ts',
      'functions/api/ai/_lib/v2.ts',
      'functions/api/ai/_lib/v2-orchestrator.ts',
    ]
    for (const file of present) {
      expect(exists(file), `${file} hilang`).toBe(true)
    }
  })

  it('route /screening hanya memakai V2 (tidak ada impor ScreeningPage V1)', () => {
    const app = readFileSync(join(root, 'src/app/App.tsx'), 'utf8')
    expect(app).toContain('ScreeningV2Page')
    expect(app).not.toContain("pages/ScreeningPage'")
  })
})