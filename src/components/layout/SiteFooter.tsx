import { Link } from 'react-router-dom'
import { useAuth } from '../../features/auth/auth-context'
import { Container } from '../ui/Container'
import { Logo } from '../ui/Logo'

const publicFooterLinks = [
  { to: '/', label: 'Beranda' },
  { to: '/education', label: 'Edukasi' },
  { to: '/privacy', label: 'Kebijakan Privasi' },
  { to: '/login', label: 'Masuk' },
  { to: '/register', label: 'Daftar' },
]

const appFooterLinks = [
  { to: '/', label: 'Beranda' },
  { to: '/dashboard', label: 'Dashboard' },
  { to: '/education', label: 'Edukasi' },
  { to: '/profile', label: 'Profil' },
  { to: '/privacy', label: 'Kebijakan Privasi' },
  { to: '/consent', label: 'Persetujuan' },
]

export function SiteFooter() {
  const { status } = useAuth()
  const footerLinks =
    status === 'authenticated' ? appFooterLinks : publicFooterLinks

  return (
    <footer className="border-t border-brand-900 bg-brand-950 text-white/75">
      <Container className="grid gap-8 py-10 md:grid-cols-[1.2fr_1fr]">
        <div>
          <Logo inverse />
          <p className="mt-4 max-w-md text-sm leading-relaxed">
            Media edukasi dan skrining awal faktor risiko anemia untuk remaja
            putri. Hasil SIRANI bukan diagnosis medis dan tidak menggantikan
            pemeriksaan Hb atau konsultasi tenaga kesehatan.
          </p>
        </div>
        <nav aria-label="Navigasi footer" className="grid grid-cols-2 gap-2">
          {footerLinks.map((link) => (
            <Link
              key={link.to}
              to={link.to}
              className="rounded-lg px-2 py-1.5 text-sm transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70"
            >
              {link.label}
            </Link>
          ))}
        </nav>
      </Container>
      <div className="border-t border-white/10">
        <Container className="flex flex-col gap-2 py-4 text-xs text-white/60 sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} SIRANI. Bukan alat diagnosis medis.</p>
          <p>
            <Link
              to="/privacy"
              className="underline transition-colors hover:text-white"
            >
              Kebijakan Privasi
            </Link>{' '}
            (draft). Kontak pengelola ditetapkan sebelum peluncuran.
          </p>
        </Container>
      </div>
    </footer>
  )
}
