// Helper build-time untuk menulis CSP `connect-src` yang tepat. Wildcard
// `*.supabase.co` hanya fallback bila URL Supabase tidak tersedia saat build;
// custom domain / self-hosted Supabase memakai origin sebenarnya.

const SUPABASE_WILDCARD_CONNECT = [
  'https://*.supabase.co',
  'wss://*.supabase.co',
]

const ALLOWED_PROTOCOLS = new Set(['https:', 'http:', 'wss:', 'ws:'])

function toHttpOrigin(value: string | undefined): string | null {
  if (!value) return null
  try {
    const url = new URL(value.trim())
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return null
    if (url.username || url.password) return null
    return url.origin
  } catch {
    return null
  }
}

function toWebSocketOrigin(origin: string): string {
  return origin.startsWith('https://')
    ? `wss://${origin.slice('https://'.length)}`
    : `ws://${origin.slice('http://'.length)}`
}

function sanitizeConnectSource(value: string): string | null {
  const trimmed = value.trim()
  if (!trimmed) return null
  try {
    const url = new URL(trimmed)
    if (!ALLOWED_PROTOCOLS.has(url.protocol)) return null
    if (url.username || url.password) return null
    return trimmed
  } catch {
    return null
  }
}

function splitList(value: string | undefined): string[] {
  if (!value) return []
  return value.split(',').map((item) => item.trim()).filter(Boolean)
}

export function connectSources(options: {
  supabaseUrl?: string
  extraConnectSrc?: string
}): string[] {
  const sources = ["'self'"]
  const origin = toHttpOrigin(options.supabaseUrl)
  if (origin) {
    sources.push(origin, toWebSocketOrigin(origin))
  } else {
    sources.push(...SUPABASE_WILDCARD_CONNECT)
  }

  for (const candidate of splitList(options.extraConnectSrc)) {
    const source = sanitizeConnectSource(candidate)
    if (source && !sources.includes(source)) sources.push(source)
  }
  return sources
}

export function renderHeaders(
  template: string,
  options: { supabaseUrl?: string; extraConnectSrc?: string },
): string {
  if (!template.includes('connect-src')) return template
  const directive = `connect-src ${connectSources(options).join(' ')}`
  return template.replace(/connect-src[^\n;]*/g, directive)
}