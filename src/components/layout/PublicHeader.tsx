import { Link } from 'react-router-dom'
import { publicNavigation } from '../../app/navigation'
import { useAuth } from '../../features/auth/auth-context'
import { useMobileMenu } from '../../hooks/useMobileMenu'
import { buttonStyles } from '../ui/Button'
import { Container } from '../ui/Container'
import { CloseIcon, MenuIcon } from '../ui/Icons'
import { Logo } from '../ui/Logo'
import { NavLinks } from './NavLinks'

export function PublicHeader() {
  const { open, triggerRef, toggle, close } = useMobileMenu()
  const { status } = useAuth()

  return (
    <header className="sticky top-0 z-40 border-b border-line/80 bg-surface/90 backdrop-blur">
      <Container className="flex h-16 items-center justify-between gap-4">
        <Link
          to="/"
          aria-label="HEMOSYS — beranda"
          onClick={close}
          className="shrink-0 rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2"
        >
          <Logo />
        </Link>

        <nav aria-label="Navigasi utama" className="hidden items-center gap-1 lg:flex">
          <NavLinks items={publicNavigation} />
        </nav>

        <div className="hidden items-center gap-2 lg:flex">
          {status === 'authenticated' ? (
            <Link to="/dashboard" className={buttonStyles({ size: 'sm' })}>
              Dashboard
            </Link>
          ) : status === 'unauthenticated' ? (
            <>
              <Link
                to="/login"
                className={buttonStyles({ variant: 'ghost', size: 'sm' })}
              >
                Masuk
              </Link>
              <Link to="/register" className={buttonStyles({ size: 'sm' })}>
                Daftar
              </Link>
            </>
          ) : null}
        </div>

        <button
          ref={triggerRef}
          type="button"
          onClick={toggle}
          aria-expanded={open}
          aria-controls="public-mobile-navigation"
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

      <div
        id="public-mobile-navigation"
        className={`border-t border-line bg-surface lg:hidden ${open ? 'block' : 'hidden'}`}
      >
        <Container className="space-y-4 py-4">
          <nav aria-label="Navigasi seluler" className="space-y-1">
            <NavLinks
              items={publicNavigation}
              mobile
              onNavigate={close}
            />
          </nav>
          <div className="flex flex-col gap-2 border-t border-line pt-4">
            {status === 'authenticated' ? (
              <Link
                to="/dashboard"
                onClick={close}
                className={buttonStyles({ className: 'w-full' })}
              >
                Dashboard
              </Link>
            ) : status === 'unauthenticated' ? (
              <>
                <Link
                  to="/login"
                  onClick={close}
                  className={buttonStyles({
                    variant: 'secondary',
                    className: 'w-full',
                  })}
                >
                  Masuk
                </Link>
                <Link
                  to="/register"
                  onClick={close}
                  className={buttonStyles({ className: 'w-full' })}
                >
                  Daftar
                </Link>
              </>
            ) : null}
          </div>
        </Container>
      </div>
    </header>
  )
}
