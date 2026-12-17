import { useEffect, useState } from 'react'
import { useAuth } from './auth-context'

export type UserRole = 'student' | 'admin' | 'super_admin'

export function isAdminRole(role: UserRole): boolean {
  return role === 'admin' || role === 'super_admin'
}

export function homeForRole(role: UserRole): string {
  return isAdminRole(role) ? '/admin' : '/dashboard'
}

// Sumber role tepercaya adalah backend (`/api/account/role` membaca user_roles).
// Kegagalan/permintaan gagal diperlakukan sebagai 'student' (least privilege;
// endpoint admin tetap memverifikasi role sendiri).
export async function fetchUserRole(token: string): Promise<UserRole> {
  if (!token) return 'student'
  try {
    const response = await fetch('/api/account/role', {
      headers: { Authorization: `Bearer ${token}` },
    })
    if (!response.ok) return 'student'
    const body: unknown = await response.json().catch(() => null)
    const role =
      body && typeof body === 'object'
        ? (body as { role?: unknown }).role
        : null
    return role === 'admin' || role === 'super_admin' ? role : 'student'
  } catch {
    return 'student'
  }
}

export interface UserRoleState {
  role: UserRole
  ready: boolean
}

export function useUserRole(): UserRoleState {
  const { status, session } = useAuth()
  const token = session?.access_token ?? ''
  const [state, setState] = useState<UserRoleState>({
    role: 'student',
    ready: false,
  })

  useEffect(() => {
    if (status === 'loading') {
      setState({ role: 'student', ready: false })
      return
    }
    if (status !== 'authenticated' || !token) {
      setState({ role: 'student', ready: true })
      return
    }

    let active = true
    setState((current) => ({ ...current, ready: false }))
    void fetchUserRole(token).then((role) => {
      if (active) setState({ role, ready: true })
    })
    return () => {
      active = false
    }
  }, [status, token])

  return state
}
