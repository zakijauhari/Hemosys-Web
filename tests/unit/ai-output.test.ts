import { describe, expect, it } from 'vitest'
import {
  REQUIRED_DISCLAIMER,
  validateExplanationOutput,
} from '../../functions/api/ai/_lib/output'

const findingCodes = new Set(['reported_frequent_fatigue'])

function validOutput() {
  return {
    summary: 'Kelelahan yang sering dilaporkan perlu diperhatikan.',
    findings_explained: [
      {
        finding_code: 'reported_frequent_fatigue',
        explanation: 'Kamu melaporkan sering merasa lelah.',
      },
    ],
    education_links: [],
    next_steps: [],
    disclaimer: REQUIRED_DISCLAIMER,
  }
}

describe('validateExplanationOutput', () => {
  it('menerima output yang sesuai schema dan input', () => {
    const result = validateExplanationOutput(validOutput(), {
      inputFindingCodes: findingCodes,
    })
    expect(result.ok).toBe(true)
  })

  it('menolak finding yang tidak ada di input', () => {
    const output = validOutput()
    output.findings_explained[0].finding_code = 'invented_finding'
    const result = validateExplanationOutput(output, {
      inputFindingCodes: findingCodes,
    })
    expect(result.ok).toBe(false)
  })

  it('menolak finding input yang tidak dijelaskan', () => {
    const result = validateExplanationOutput(
      {
        ...validOutput(),
        findings_explained: [],
      },
      { inputFindingCodes: findingCodes },
    )
    expect(result.ok).toBe(false)
  })

  it('menolak education link di luar katalog approved', () => {
    const output = { ...validOutput(), education_links: ['artikel-baru'] }
    const result = validateExplanationOutput(output, {
      inputFindingCodes: findingCodes,
    })
    expect(result.ok).toBe(false)
  })

  it('menolak next step di luar katalog approved', () => {
    const output = { ...validOutput(), next_steps: ['Minum suplemen 2x sehari'] }
    const result = validateExplanationOutput(output, {
      inputFindingCodes: findingCodes,
    })
    expect(result.ok).toBe(false)
  })

  it('menerima link dan next step bila ada di allowlist', () => {
    const output = {
      ...validOutput(),
      education_links: ['mengenal-anemia'],
      next_steps: ['Bicarakan dengan tenaga kesehatan'],
    }
    const result = validateExplanationOutput(output, {
      inputFindingCodes: findingCodes,
      allowedEducationSlugs: new Set(['mengenal-anemia']),
      allowedNextSteps: new Set(['Bicarakan dengan tenaga kesehatan']),
    })
    expect(result.ok).toBe(true)
  })

  it('menolak disclaimer yang diubah model', () => {
    const output = { ...validOutput(), disclaimer: 'Kamu anemia.' }
    const result = validateExplanationOutput(output, {
      inputFindingCodes: findingCodes,
    })
    expect(result.ok).toBe(false)
  })

  it('menolak field tambahan dan finding duplikat', () => {
    const extra = { ...validOutput(), diagnosis: 'anemia' }
    expect(
      validateExplanationOutput(extra, { inputFindingCodes: findingCodes }).ok,
    ).toBe(false)

    const duplicate = validOutput()
    duplicate.findings_explained.push({
      finding_code: 'reported_frequent_fatigue',
      explanation: 'Duplikat.',
    })
    expect(
      validateExplanationOutput(duplicate, {
        inputFindingCodes: findingCodes,
      }).ok,
    ).toBe(false)
  })
})