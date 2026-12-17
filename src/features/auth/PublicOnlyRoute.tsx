import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from './auth-context'
import { AuthLoadingScreen } from './AuthLoadingScreen'
import { getSafeReturnPath } from './redirect'
import { homeForRole, isAdminRole, useUserRole } from './role'

export function PublicOnlyRoute() {
  const { status } = useAuth()
  const { role, ready } = useUserRole()
  const location = useLocation()

  if (status === 'loading') {
    return <AuthLoadingScreen />
  }

  if (status === 'authenticated') {
    if (!ready) {
      return <AuthLoadingScreen />
    }
    // Admin selalu ke dashboard admin; jalur "kembali ke halaman" hanya untuk siswi.
    const target = isAdminRole(role)
      ? homeForRole(role)
      : (getSafeReturnPath(location.state) ?? '/dashboard')
    return <Navigate to={target} replace />
  }

  return <Outlet />
}
