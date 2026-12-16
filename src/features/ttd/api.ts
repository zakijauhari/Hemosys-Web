export class TtdApiError extends Error {
  readonly status: number

  constructor(message: string, status: number) {
    super(message)
    this.status = status
  }
}

export interface TtdSchedule {
  id: string
  start_date: string
  preferred_day: number
  preferred_time: string | null
  instructions: string | null
  active: boolean
  created_at: string
  updated_at: string
}

export interface TtdLog {
  id: string
  schedule_id: string | null
  logged_date: string
  status: 'taken' | 'skipped'
  note: string | null
  created_at: string
}

export interface TtdData {
  schedule: TtdSchedule | null
  logs: TtdLog[]
}

export interface TtdScheduleInput {
  start_date: string
  preferred_day: number
  preferred_time: string | null
  instructions: string | null
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

async function request<T>(
  path: string,
  init: RequestInit,
  token: string,
): Promise<T> {
  let response: Response
  try {
    response = await fetch(path, {
      ...init,
      headers: {
        'content-type': 'application/json',
        Authorization: `Bearer ${token}`,
        ...init.headers,
      },
    })
  } catch {
    throw new TtdApiError(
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
    throw new TtdApiError(message, response.status)
  }

  return body as T
}

export function getTtdData(token: string): Promise<TtdData> {
  return request<TtdData>('/api/ttd', {}, token)
}

export function saveTtdSchedule(
  token: string,
  input: TtdScheduleInput,
): Promise<{ schedule: TtdSchedule }> {
  return request<{ schedule: TtdSchedule }>(
    '/api/ttd/schedule',
    { method: 'PUT', body: JSON.stringify(input) },
    token,
  )
}

export function markTtdTaken(
  token: string,
  loggedDate: string,
): Promise<{ log: TtdLog }> {
  return request<{ log: TtdLog }>(
    '/api/ttd/logs',
    { method: 'POST', body: JSON.stringify({ logged_date: loggedDate }) },
    token,
  )
}

export function unmarkTtdTaken(
  token: string,
  loggedDate: string,
): Promise<{ ok: true }> {
  return request<{ ok: true }>(
    `/api/ttd/logs?date=${encodeURIComponent(loggedDate)}`,
    { method: 'DELETE' },
    token,
  )
}