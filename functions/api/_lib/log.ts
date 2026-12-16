// Logging terstruktur yang aman: hanya nilai skalar, kunci sensitif dibuang,
// string dipotong. Tidak ada PII, token, prompt, atau data kesehatan yang
// boleh masuk. Kegagalan logging tidak pernah menjatuhkan request.

const SENSITIVE_FRAGMENTS = [
  'token',
  'secret',
  'password',
  'passwd',
  'authorization',
  'apikey',
  'email',
  'phone',
  'address',
  'birth',
  'dob',
  'prompt',
  'answer',
  'raw',
  'note',
  'hb',
  'health',
  'weight',
  'height',
  'muac',
  'name',
  'credential',
  'cookie',
]

const MAX_STRING_LENGTH = 120
const EVENT_PATTERN = /^[a-z0-9_.-]{1,60}$/

function isSensitiveKey(key: string): boolean {
  const normalized = key.replace(/[_\-\s]/g, '').toLowerCase()
  return SENSITIVE_FRAGMENTS.some((fragment) => normalized.includes(fragment))
}

export function sanitizeLogFields(
  fields: Record<string, unknown> = {},
): Record<string, unknown> {
  const safe: Record<string, unknown> = {}
  for (const [key, value] of Object.entries(fields)) {
    if (isSensitiveKey(key)) continue
    if (value === null || typeof value === 'boolean' || typeof value === 'number') {
      safe[key] = value
      continue
    }
    if (typeof value === 'string') {
      safe[key] = value.slice(0, MAX_STRING_LENGTH)
    }
    // Object/array sengaja dibuang agar payload tidak ikut ter-log.
  }
  return safe
}

export function sanitizeEventName(event: string): string {
  const normalized = event.trim().toLowerCase()
  return EVENT_PATTERN.test(normalized) ? normalized : 'invalid_event'
}

export function logServerEvent(
  event: string,
  fields?: Record<string, unknown>,
): void {
  try {
    console.log(
      JSON.stringify({
        event: sanitizeEventName(event),
        timestamp: new Date().toISOString(),
        ...sanitizeLogFields(fields),
      }),
    )
  } catch {
    // Observability gagal tidak boleh menjatuhkan request.
  }
}