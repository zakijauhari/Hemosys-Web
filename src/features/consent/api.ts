function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

export class ConsentApiError extends Error {
  readonly status: number

  constructor(message: string, status: number) {
    super(message)
    this.status = status
  }
}

export interface ConsentRecord {
  purpose: string
  status: 'granted' | 'withdrawn'
  notice_version: string
  decided_at: string
  actor_type?: string
  age_band_at_consent?: string | null
}

export interface ConsentNotice {
  version: string
  title: string
  content_url: string | null
  effective_from: string
}

export interface ConsentOverview {
  notice: ConsentNotice | null
  age_band: string | null
  consents: ConsentRecord[]
  latest?: Record<string, ConsentRecord>
  can_use_health_data: boolean
  guardian_required: boolean
  guardian_consent_status: 'not_required' | 'not_available'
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
    throw new ConsentApiError(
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
    throw new ConsentApiError(message, response.status)
  }

  return body as T
}

export function getConsentOverview(token: string): Promise<ConsentOverview> {
  return request<ConsentOverview>('/api/account/consent', token)
}

export function grantConsent(
  token: string,
  noticeVersion: string,
  aiExplanation = false,
): Promise<ConsentOverview> {
  return request<ConsentOverview>('/api/account/consent', token, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      notice_version: noticeVersion,
      service: true,
      health_data: true,
      ai_explanation: aiExplanation,
    }),
  })
}