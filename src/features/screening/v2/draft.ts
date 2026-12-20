import type { V2Answers } from './validation'

const KEY_PREFIX = 'sirani.screening.v2.draft:'
const LAST_RESULT_PREFIX = 'sirani.screening.v2.last:'

export interface ScreeningV2Draft {
  answers: V2Answers
  stepIndex: number
  clientRequestId: string
}

function storage(): Storage | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null
    return window.localStorage
  } catch {
    return null
  }
}

export function draftKey(userId: string): string {
  return `${KEY_PREFIX}${userId}`
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

export function loadV2Draft(userId: string): ScreeningV2Draft | null {
  const store = storage()
  if (!store) return null
  try {
    const raw = store.getItem(draftKey(userId))
    if (!raw) return null
    const parsed: unknown = JSON.parse(raw)
    if (!isRecord(parsed)) return null
    if (!isRecord(parsed.answers)) return null
    if (typeof parsed.clientRequestId !== 'string' || !parsed.clientRequestId) {
      return null
    }
    const stepIndex =
      typeof parsed.stepIndex === 'number' && Number.isInteger(parsed.stepIndex)
        ? Math.max(0, parsed.stepIndex)
        : 0
    const answers: V2Answers = {}
    for (const [key, value] of Object.entries(parsed.answers)) {
      if (typeof value === 'string' || typeof value === 'number') {
        answers[key] = value
      }
    }
    return { answers, stepIndex, clientRequestId: parsed.clientRequestId }
  } catch {
    return null
  }
}

export function saveV2Draft(userId: string, draft: ScreeningV2Draft): void {
  const store = storage()
  if (!store) return
  try {
    store.setItem(draftKey(userId), JSON.stringify(draft))
  } catch {
    // penyimpanan lokal gagal tidak boleh menghentikan pengisian
  }
}

export function clearV2Draft(userId: string): void {
  const store = storage()
  if (!store) return
  try {
    store.removeItem(draftKey(userId))
  } catch {
    // abaikan
  }
}

export function lastResultKey(userId: string): string {
  return `${LAST_RESULT_PREFIX}${userId}`
}

export function saveLastResult(userId: string, sessionId: string): void {
  const store = storage()
  if (!store) return
  try {
    store.setItem(lastResultKey(userId), sessionId)
  } catch {
    // abaikan
  }
}

export function loadLastResult(userId: string): string | null {
  const store = storage()
  if (!store) return null
  try {
    const value = store.getItem(lastResultKey(userId))
    return value && value.trim() ? value : null
  } catch {
    return null
  }
}

export function clearLastResult(userId: string): void {
  const store = storage()
  if (!store) return
  try {
    store.removeItem(lastResultKey(userId))
  } catch {
    // abaikan
  }
}