import { Outlet } from 'react-router-dom'
import { AppHeader } from './AppHeader'
import { SiteFooter } from './SiteFooter'
import { SkipLink } from './SkipLink'

export function AppLayout() {
  return (
    <div className="flex min-h-dvh flex-col bg-surface">
      <SkipLink />
      <AppHeader />
      <main id="main-content" tabIndex={-1} className="flex-1">
        <Outlet />
      </main>
      <SiteFooter />
    </div>
  )
}
