import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from './auth-context'
import { AuthLoadingScreen } from './AuthLoadingScreen'
import { getSafeReturnPath } from './redirect'

export function PublicOnlyRoute() {
  const { status } = useAuth()
  const location = useLocation()

  if (status === 'loading') {
    return <AuthLoadingScreen />
  }

  if (status === 'authenticated') {
    return (
      <Navigate to={getSafeReturnPath(location.state) ?? '/dashboard'} replace />
    )
  }

  return <Outlet />
}
