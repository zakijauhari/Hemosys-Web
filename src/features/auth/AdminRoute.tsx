import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from './auth-context'
import { AuthLoadingScreen } from './AuthLoadingScreen'
import { homeForRole, isAdminRole, useUserRole } from './role'

// Hanya admin/super_admin yang boleh melihat dashboard admin. Non-admin
// diarahkan ke dashboard siswi. Endpoint admin tetap memverifikasi role di
// backend; guard ini hanya untuk pengalaman UI.
export function AdminRoute() {
  const { status } = useAuth()
  const { role, ready } = useUserRole()

  if (status === 'loading' || !ready) return <AuthLoadingScreen />

  if (status === 'unauthenticated') {
    return <Navigate to="/login" replace />
  }

  if (!isAdminRole(role)) {
    return <Navigate to={homeForRole('student')} replace />
  }

  return <Outlet />
}
