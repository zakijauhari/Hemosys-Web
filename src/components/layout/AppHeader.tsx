import { useState } from 'react'
import { Link } from 'react-router-dom'
import { appNavigation } from '../../app/navigation'
import { AuthAlert } from '../../features/auth/AuthAlert'
import { useAuth } from '../../features/auth/auth-context'
import { getUserDisplayName } from '../../features/auth/auth-user'
import { useMobileMenu } from '../../hooks/useMobileMenu'
import { Badge } from '../ui/Badge'
import { buttonStyles } from '../ui/Button'
import { Container } from '../ui/Container'
import { CloseIcon, LogoutIcon, MenuIcon } from '../ui/Icons'
import { Logo } from '../ui/Logo'
import { NavLinks } from './NavLinks'

export function AppHeader() {
  const { open, triggerRef, toggle, close } = useMobileMenu()
  const { status, user, signOut } = useAuth()
  const [signingOut, setSigningOut] = useState(false)
  const [signOutError, setSignOutError] = useState<string | null>(null)
  const displayName = getUserDisplayName(user)

  const handleSignOut = async () => {
    if (signingOut) return

    setSignOutError(null)
    setSigningOut(true)
    const result = await signOut()

    if (!result.ok) {
      setSignOutError(result.message)
      setSigningOut(false)
    }
  }

  if (status !== 'authenticated') {
    return null
  }

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-white/95 backdrop-blur">
      <Container className="flex h-16 items-center justify-between gap-4">
        <Link
          to="/dashboard"
          aria-label="HEMOSYS — dashboard"
          onClick={close}
          className="shrink-0 rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2"
        >
          <Logo />
        </Link>

        <nav
          aria-label="Navigasi aplikasi"
          className="hidden items-center gap-1 lg:flex"
        >
          <NavLinks items={appNavigation} />
        </nav>

        <div className="hidden items-center gap-3 lg:flex">
          <Badge tone="neutral">Pratinjau</Badge>
          <div className="max-w-40 text-right">
            <p className="text-[11px] leading-tight text-muted">Masuk sebagai</p>
            <p className="truncate text-sm font-semibold text-ink">
              {displayName}
            </p>
          </div>
          <button
            type="button"
            onClick={handleSignOut}
            disabled={signingOut}
            aria-busy={signingOut}
            aria-label={`Keluar dari akun ${displayName}`}
            className={buttonStyles({ variant: 'secondary', size: 'sm' })}
          >
            <LogoutIcon className="h-4 w-4" />
            {signingOut ? 'Keluar...' : 'Keluar'}
          </button>
        </div>

        <button
          ref={triggerRef}
          type="button"
          onClick={toggle}
          aria-expanded={open}
          aria-controls="app-mobile-navigation"
          aria-label={open ? 'Tutup menu navigasi' : 'Buka menu navigasi'}
          className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-line bg-white text-ink transition hover:bg-surface-muted lg:hidden"
        >
          {open ? (
            <CloseIcon className="h-5 w-5" />
          ) : (
            <MenuIcon className="h-5 w-5" />
          )}
        </button>
      </Container>

      {signOutError ? (
        <div className="border-t border-line bg-white">
          <Container className="py-2">
            <AuthAlert>{signOutError}</AuthAlert>
          </Container>
        </div>
      ) : null}

      <div
        id="app-mobile-navigation"
        className={`border-t border-line bg-white lg:hidden ${open ? 'block' : 'hidden'}`}
      >
        <Container className="space-y-4 py-4">
          <nav aria-label="Navigasi aplikasi seluler" className="space-y-1">
            <NavLinks items={appNavigation} mobile onNavigate={close} />
          </nav>
          <div className="space-y-3 border-t border-line pt-4">
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[11px] leading-tight text-muted">
                  Masuk sebagai
                </p>
                <p className="truncate text-sm font-semibold text-ink">
                  {displayName}
                </p>
              </div>
              <Badge tone="neutral">Pratinjau</Badge>
            </div>
            <button
              type="button"
              onClick={handleSignOut}
              disabled={signingOut}
              aria-busy={signingOut}
              className={buttonStyles({
                variant: 'secondary',
                size: 'sm',
                className: 'w-full',
              })}
            >
              <LogoutIcon className="h-4 w-4" />
              {signingOut ? 'Keluar...' : 'Keluar'}
            </button>
          </div>
        </Container>
      </div>
    </header>
  )
}
