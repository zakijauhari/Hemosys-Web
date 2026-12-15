export const AGE_BANDS = ['under_12', '12_15', '16_17', '18_plus'] as const
export type AgeBand = (typeof AGE_BANDS)[number]

export const AGE_BAND_OPTIONS: { value: AgeBand; label: string }[] = [
  { value: 'under_12', label: 'Di bawah 12 tahun' },
  { value: '12_15', label: '12–15 tahun' },
  { value: '16_17', label: '16–17 tahun' },
  { value: '18_plus', label: '18 tahun atau lebih' },
]

export function getAgeBandLabel(value: string | null): string {
  return AGE_BAND_OPTIONS.find((option) => option.value === value)?.label ?? 'Belum diisi'
}

export interface AgeBandResponse {
  age_band: AgeBand | null
  declared_at: string | null
}

export type DeletionStatus =
  | 'pending'
  | 'approved'
  | 'rejected'
  | 'cancelled'
  | 'completed'
  | 'failed'

export interface DeletionRequestSummary {
  id: string
  status: DeletionStatus
  reason_code: string | null
  requested_at: string
  reviewed_at: string | null
  completed_at: string | null
}

export interface DeletionListResponse {
  items: DeletionRequestSummary[]
}

export interface DeletionResponse {
  request: DeletionRequestSummary
}

export class AccountApiError extends Error {
  readonly status: number

  constructor(message: string, status: number) {
    super(message)
    this.status = status
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

async function request<T>(
  path: string,
  token: string,
  init: RequestInit = {},
): Promise<T> {
  let response: Response
  try {
    response = await fetch(path, {
      ...init,
      headers: {
        Authorization: `Bearer ${token}`,
        ...init.headers,
      },
    })
  } catch {
    throw new AccountApiError(
      'Tidak dapat menghubungi server. Periksa koneksi lalu coba lagi.',
      0,
    )
  }

  let body: unknown = null
  try {
    body = await response.json()
  } catch {
    body = null
  }

  if (!response.ok) {
    const message =
      isRecord(body) && typeof body.error === 'string'
        ? body.error
        : 'Permintaan gagal diproses'
    throw new AccountApiError(message, response.status)
  }

  return body as T
}

export function getAgeBand(token: string): Promise<AgeBandResponse> {
  return request<AgeBandResponse>('/api/account/age-band', token)
}

export function updateAgeBand(
  token: string,
  ageBand: AgeBand,
): Promise<AgeBandResponse> {
  return request<AgeBandResponse>('/api/account/age-band', token, {
    method: 'PUT',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ age_band: ageBand }),
  })
}

export function listDeletionRequests(
  token: string,
): Promise<DeletionListResponse> {
  return request<DeletionListResponse>('/api/account/deletion-request', token)
}

export function createDeletionRequest(
  token: string,
  confirmation: string,
): Promise<DeletionResponse> {
  return request<DeletionResponse>('/api/account/deletion-request', token, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ confirmation }),
  })
}

export function cancelDeletionRequest(token: string): Promise<DeletionResponse> {
  return request<DeletionResponse>('/api/account/deletion-request', token, {
    method: 'DELETE',
  })
}
