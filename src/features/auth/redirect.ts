const ALLOWED_RETURN_PATHS = new Set([
  '/dashboard',
  '/profile',
  '/education',
])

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
    if (!ALLOWED_RETURN_PATHS.has(url.pathname)) return null
    return `${url.pathname}${url.search}${url.hash}`
  } catch {
    return null
  }
}
