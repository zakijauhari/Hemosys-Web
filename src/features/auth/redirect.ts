const ALLOWED_EXACT_PATHS = new Set([
  '/dashboard',
  '/profile',
  '/education',
  '/screening',
  '/screening/history',
])

// Detail skrining memakai UUID dari backend; path lain di bawah prefix ini
// tidak diizinkan menjadi tujuan redirect.
const SCREENING_DETAIL_PATH =
  /^\/screening\/history\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/**
 * Only same-origin application paths are accepted. External URLs, protocol
 * relative URLs, and unknown paths fall back to the dashboard.
 */
export function getSafeReturnPath(state: unknown): string | null {
  if (typeof state !== 'object' || state === null || !('from' in state)) {
    return null
  }

  const from = (state as { from?: unknown }).from
  if (typeof from !== 'string') return null

  try {
    const url = new URL(from, 'https://hemosys.invalid')
    if (url.origin !== 'https://hemosys.invalid') return null
    if (url.username || url.password) return null
    if (
      !ALLOWED_EXACT_PATHS.has(url.pathname) &&
      !SCREENING_DETAIL_PATH.test(url.pathname)
    ) {
      return null
    }
    return `${url.pathname}${url.search}${url.hash}`
  } catch {
    return null
  }
}
