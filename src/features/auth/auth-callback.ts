// Supabase menaruh hasil tautan email (konfirmasi/recovery) di hash URL.
// Pada tautan yang gagal, hash TIDAK dibersihkan, sehingga bisa dibaca di sini.
// Pada tautan sukses, sesi sudah terbentuk dan hash dibersihkan oleh supabase-js;
// halaman cukup memakai status autentikasi.

export interface AuthRedirectInfo {
  type: string | null
  error: string | null
  errorCode: string | null
  errorDescription: string | null
}

const EMPTY: AuthRedirectInfo = {
  type: null,
  error: null,
  errorCode: null,
  errorDescription: null,
}

function parseParams(source: string): URLSearchParams {
  const stripped = source.startsWith('#') || source.startsWith('?')
    ? source.slice(1)
    : source
  return new URLSearchParams(stripped)
}

export function parseAuthRedirect(
  search: string,
  hash: string,
): AuthRedirectInfo {
  const query = parseParams(search)
  const fragment = parseParams(hash)
  const get = (key: string) => fragment.get(key) ?? query.get(key)
  return {
    type: get('type'),
    error: get('error'),
    errorCode: get('error_code'),
    errorDescription: get('error_description'),
  }
}

export function readAuthRedirect(): AuthRedirectInfo {
  if (typeof window === 'undefined') return EMPTY
  return parseAuthRedirect(window.location.search, window.location.hash)
}

export function hasAuthRedirectError(info: AuthRedirectInfo): boolean {
  return Boolean(info.error || info.errorCode)
}