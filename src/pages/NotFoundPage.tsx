import { Link } from 'react-router-dom'
import { buttonStyles } from '../components/ui/Button'
import { Container } from '../components/ui/Container'
import { useDocumentTitle } from '../hooks/useDocumentTitle'

export function NotFoundPage() {
  useDocumentTitle('Halaman tidak ditemukan — HEMOSYS')

  return (
    <Container className="flex flex-col items-center py-20 text-center sm:py-28">
      <p className="text-sm font-semibold uppercase tracking-[0.18em] text-brand-700">
        404
      </p>
      <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">
        Halaman tidak ditemukan
      </h1>
      <p className="mt-3 max-w-md text-sm leading-relaxed text-muted">
        Alamat yang kamu buka tidak tersedia. Periksa kembali tautan atau
        kembali ke halaman utama.
      </p>
      <div className="mt-8 flex flex-col gap-3 sm:flex-row">
        <Link to="/" className={buttonStyles()}>
          Kembali ke beranda
        </Link>
        <Link to="/dashboard" className={buttonStyles({ variant: 'secondary' })}>
          Buka dashboard
        </Link>
      </div>
    </Container>
  )
}
