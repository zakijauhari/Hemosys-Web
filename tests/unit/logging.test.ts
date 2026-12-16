import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  logServerEvent,
  sanitizeEventName,
  sanitizeLogFields,
} from '../../functions/api/_lib/log'

afterEach(() => {
  vi.restoreAllMocks()
})

describe('sanitizeLogFields', () => {
  it('membuang PII, token, prompt, dan data kesehatan', () => {
    const safe = sanitizeLogFields({
      status: 'fallback',
      count: 3,
      ok: true,
      email: 'uji@contoh.test',
      token: 'rahasia',
      password: 'rahasia',
      promptVersion: 'v1',
      answerText: 'ya',
      hbValue: 11.5,
      health_data: { findings: ['x'] },
      rawPayload: { q: 1 },
      display_name: 'Nama',
      note: 'catatan',
      nested: { secret: 'x' },
    })

    expect(safe).toEqual({ status: 'fallback', count: 3, ok: true })
    const serialized = JSON.stringify(safe)
    expect(serialized).not.toContain('uji@contoh.test')
    expect(serialized).not.toContain('rahasia')
    expect(serialized).not.toContain('Nama')
  })

  it('memotong string panjang', () => {
    const long = 'a'.repeat(200)
    const safe = sanitizeLogFields({ detail: long })
    expect(typeof safe.detail).toBe('string')
    expect((safe.detail as string).length).toBe(120)
  })
})

describe('sanitizeEventName', () => {
  it('hanya menerima nama event aman', () => {
    expect(sanitizeEventName('api_error')).toBe('api_error')
    expect(sanitizeEventName('AI_Explanation')).toBe('ai_explanation')
    expect(sanitizeEventName('event with spaces')).toBe('invalid_event')
    expect(sanitizeEventName('event;drop')).toBe('invalid_event')
  })
})

describe('logServerEvent', () => {
  it('menulis JSON terstruktur tanpa data sensitif', () => {
    const spy = vi.spyOn(console, 'log').mockImplementation(() => {})
    logServerEvent('api_error', {
      status: 500,
      errorType: 'TypeError',
      email: 'uji@contoh.test',
      health: 'hb rendah',
    })

    expect(spy).toHaveBeenCalledOnce()
    const payload = JSON.parse(String(spy.mock.calls[0]?.[0])) as Record<
      string,
      unknown
    >
    expect(payload.event).toBe('api_error')
    expect(payload.status).toBe(500)
    expect(payload.errorType).toBe('TypeError')
    expect(typeof payload.timestamp).toBe('string')
    expect(JSON.stringify(payload)).not.toContain('uji@contoh.test')
    expect(JSON.stringify(payload)).not.toContain('hb rendah')
  })

  it('tidak melempar bila logging gagal', () => {
    vi.spyOn(console, 'log').mockImplementation(() => {
      throw new Error('console rusak')
    })
    expect(() => logServerEvent('api_error', { status: 500 })).not.toThrow()
  })
})