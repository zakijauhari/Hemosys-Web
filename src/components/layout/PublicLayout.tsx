import { Outlet } from 'react-router-dom'
import { PublicHeader } from './PublicHeader'
import { SiteFooter } from './SiteFooter'
import { SkipLink } from './SkipLink'

export function PublicLayout() {
  return (
    <div className="flex min-h-dvh flex-col bg-surface">
      <SkipLink />
      <PublicHeader />
      <main id="main-content" tabIndex={-1} className="flex-1">
        <Outlet />
      </main>
      <SiteFooter />
    </div>
  )
}
