import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from './auth-context'
import { AuthLoadingScreen } from './AuthLoadingScreen'
import { homeForRole, isAdminRole, useUserRole } from './role'

export function ProtectedRoute() {
  const { status } = useAuth()
  const { role, ready } = useUserRole()
  const location = useLocation()

  if (status === 'loading') {
    return <AuthLoadingScreen />
  }

  if (status === 'unauthenticated') {
    const from = `${location.pathname}${location.search}${location.hash}`
    return <Navigate to="/login" replace state={{ from }} />
  }

  if (!ready) {
    return <AuthLoadingScreen />
  }

  // Admin memakai dashboard admin, bukan alur siswi (kuesioner, consent, TTD).
  if (isAdminRole(role)) {
    return <Navigate to={homeForRole(role)} replace />
  }

  return <Outlet />
}
