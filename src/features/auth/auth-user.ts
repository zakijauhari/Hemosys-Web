import type { AuthUser } from '@supabase/supabase-js'

export function getUserDisplayName(user: AuthUser | null): string {
  const metadataName = user?.user_metadata?.display_name
  if (typeof metadataName === 'string' && metadataName.trim()) {
    return metadataName.trim().slice(0, 80)
  }

  return user?.email || 'Pengguna'
}
