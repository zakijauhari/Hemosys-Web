import { Link } from 'react-router-dom'
import { appNavigation } from '../../app/navigation'
import { useMobileMenu } from '../../hooks/useMobileMenu'
import { Badge } from '../ui/Badge'
import { buttonStyles } from '../ui/Button'
import { Container } from '../ui/Container'
import { CloseIcon, MenuIcon } from '../ui/Icons'
import { Logo } from '../ui/Logo'
import { NavLinks } from './NavLinks'

export function AppHeader() {
  const { open, toggle, close } = useMobileMenu()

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
          <Link
            to="/login"
            className={buttonStyles({ variant: 'ghost', size: 'sm' })}
          >
            Masuk
          </Link>
        </div>

        <button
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

      <div
        id="app-mobile-navigation"
        className={`border-t border-line bg-white lg:hidden ${open ? 'block' : 'hidden'}`}
      >
        <Container className="space-y-4 py-4">
          <nav aria-label="Navigasi aplikasi seluler" className="space-y-1">
            <NavLinks items={appNavigation} mobile onNavigate={close} />
          </nav>
          <div className="flex items-center justify-between border-t border-line pt-4">
            <Badge tone="neutral">Pratinjau</Badge>
            <Link
              to="/login"
              onClick={close}
              className={buttonStyles({ variant: 'secondary', size: 'sm' })}
            >
              Masuk
            </Link>
          </div>
        </Container>
      </div>
    </header>
  )
}
