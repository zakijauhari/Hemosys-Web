import { describe, expect, it } from 'vitest'
import { validateExplanationInput } from '../../functions/api/ai/_lib/input'

const validInput = {
  findings: [
    {
      code: 'reported_frequent_fatigue',
      description: 'Responden melaporkan sering merasa lelah.',
    },
  ],
  hbStatus: 'not_assessed',
}

describe('validateExplanationInput', () => {
  it('menerima input minimum yang valid', () => {
    const result = validateExplanationInput(validInput)
    expect(result.ok).toBe(true)
    if (result.ok) {
      expect(result.value.findings).toHaveLength(1)
      expect(result.value.hbStatus).toBe('not_assessed')
    }
  })

  it('menerima ageBand yang valid tanpa data identitas', () => {
    const result = validateExplanationInput({ ...validInput, ageBand: '12_15' })
    expect(result.ok).toBe(true)
  })

  it('menolak field identitas atau jawaban mentah', () => {
    for (const key of ['name', 'email', 'userId', 'rawAnswers']) {
      const result = validateExplanationInput({ ...validInput, [key]: 'x' })
      expect(result.ok).toBe(false)
    }
  })

  it('menolak finding code duplikat', () => {
    const result = validateExplanationInput({
      ...validInput,
      findings: [
        validInput.findings[0],
        validInput.findings[0],
      ],
    })
    expect(result.ok).toBe(false)
  })

  it('menolak hbStatus yang tidak dikenal', () => {
    const result = validateExplanationInput({
      ...validInput,
      hbStatus: 'diagnosed',
    })
    expect(result.ok).toBe(false)
  })

  it('menolak ageBand yang tidak dikenal', () => {
    const result = validateExplanationInput({ ...validInput, ageBand: '99_99' })
    expect(result.ok).toBe(false)
  })

  it('menolak finding dengan code/description tidak valid', () => {
    const result = validateExplanationInput({
      ...validInput,
      findings: [{ code: 'Bukan Code!', description: '' }],
    })
    expect(result.ok).toBe(false)
  })

  it('menolak findings berlebih', () => {
    const findings = Array.from({ length: 31 }, (_, index) => ({
      code: `finding_${index}`,
      description: 'Deskripsi uji.',
    }))
    const result = validateExplanationInput({ ...validInput, findings })
    expect(result.ok).toBe(false)
  })

  it('menerima followUp yang valid', () => {
    const result = validateExplanationInput({
      ...validInput,
      followUp: 'discuss_with_health_worker',
    })
    expect(result.ok).toBe(true)
    if (result.ok) {
      expect(result.value.followUp).toBe('discuss_with_health_worker')
    }
  })

  it('menolak followUp yang tidak dikenal', () => {
    const result = validateExplanationInput({
      ...validInput,
      followUp: 'diagnosis',
    })
    expect(result.ok).toBe(false)
  })
})