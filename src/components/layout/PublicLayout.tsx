import { Suspense } from 'react'
import { Outlet } from 'react-router-dom'
import { PageLoading } from './PageLoading'
import { PublicHeader } from './PublicHeader'
import { SiteFooter } from './SiteFooter'
import { SkipLink } from './SkipLink'

export function PublicLayout() {
  return (
    <div className="flex min-h-dvh flex-col bg-surface">
      <SkipLink />
      <PublicHeader />
      <main id="main-content" tabIndex={-1} className="flex-1">
        <Suspense fallback={<PageLoading />}>
          <Outlet />
        </Suspense>
      </main>
      <SiteFooter />
    </div>
  )
}
