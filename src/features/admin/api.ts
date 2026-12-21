export type AdminRole = 'admin' | 'super_admin'

export interface RespondentItem {
  session_id: string
  user_id: string
  display_name: string | null
  age_years: number | null
  status: string
  questionnaire_version: string | null
  submitted_at: string | null
  created_at: string
  result_status: 'available' | 'not_recorded' | 'unavailable'
  factors: string[]
}

export interface RespondentsPage {
  items: RespondentItem[]
  pagination: { page: number; page_size: number; total: number }
}

export interface RespondentAnswer {
  question_number: number
  question_id: string | null
  sub_field: string | null
  answer_code: string | null
  answer_text: string | null
  numeric_value: number | null
  unit: string | null
}

export interface RespondentExplanation {
  provider: string
  model_id: string
  prompt_version: string
  explanation: {
    summary?: string
    factors_narrated?: { factor_id: string; explanation: string }[]
    disclaimer?: string
  }
  status: string
  created_at: string
}

export interface RespondentDetail {
  session: {
    id: string
    user_id: string
    status: string
    questionnaire_code?: string | null
    questionnaire_version?: string | null
    ruleset_version?: string | null
    submitted_at: string | null
    created_at: string
  }
  answers: RespondentAnswer[]
  result: unknown
  result_status: string
  explanation: RespondentExplanation | null
}

export class AdminApiError extends Error {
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
      headers: { Authorization: `Bearer ${token}`, ...init.headers },
    })
  } catch {
    throw new AdminApiError(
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
    throw new AdminApiError(message, response.status)
  }

  return body as T
}

export function listRespondents(
  token: string,
  page = 1,
  pageSize = 20,
): Promise<RespondentsPage> {
  const params = new URLSearchParams({
    page: String(page),
    page_size: String(pageSize),
  })
  return request<RespondentsPage>(
    `/api/admin/respondents?${params.toString()}`,
    token,
  )
}

export function getRespondentDetail(
  token: string,
  sessionId: string,
): Promise<RespondentDetail> {
  return request<RespondentDetail>(
    `/api/admin/screenings/${encodeURIComponent(sessionId)}`,
    token,
  )
}

export interface AdminFactorStat {
  factor_id: string
  label: string
  count: number
}

export interface AdminAgeStat {
  age_band: string
  count: number
}

export interface AdminTrendPoint {
  month: string
  count: number
}

export interface AdminStats {
  total_sessions: number
  total_respondents: number
  factor_distribution: AdminFactorStat[]
  age_distribution: AdminAgeStat[]
  trend: AdminTrendPoint[]
}

export function getAdminStats(token: string): Promise<AdminStats> {
  return request<AdminStats>('/api/admin/stats', token)
}
