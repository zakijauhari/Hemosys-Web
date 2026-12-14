import { HttpError } from '../../admin/_lib/authorize'

export const AGE_BANDS = ['under_12', '12_15', '16_17', '18_plus'] as const
export type AgeBand = (typeof AGE_BANDS)[number]

export const DELETION_CONFIRMATION = 'HAPUS AKUN'

export const DELETION_REASON_CODES = ['no_longer_used', 'privacy', 'other'] as const
export type DeletionReasonCode = (typeof DELETION_REASON_CODES)[number]

export function isAgeBand(value: unknown): value is AgeBand {
  return typeof value === 'string' && (AGE_BANDS as readonly string[]).includes(value)
}

export function parseReasonCode(value: unknown): DeletionReasonCode | null {
  if (value === undefined || value === null || value === '') return null
  if (
    typeof value === 'string' &&
    (DELETION_REASON_CODES as readonly string[]).includes(value)
  ) {
    return value as DeletionReasonCode
  }
  throw new HttpError(400, 'reason_code tidak valid')
}

export async function readJsonObject(
  request: Request,
): Promise<Record<string, unknown>> {
  try {
    const body: unknown = await request.json()
    if (body && typeof body === 'object' && !Array.isArray(body)) {
      return body as Record<string, unknown>
    }
  } catch {
    // jatuh ke error di bawah
  }
  throw new HttpError(400, 'Body JSON tidak valid')
}
