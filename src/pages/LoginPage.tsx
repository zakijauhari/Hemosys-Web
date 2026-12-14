import { Link } from 'react-router-dom'
import { Badge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { Container } from '../components/ui/Container'
import { FormField } from '../components/ui/FormField'
import { ArrowLeftIcon } from '../components/ui/Icons'
import { useDocumentTitle } from '../hooks/useDocumentTitle'

export function LoginPage() {
  useDocumentTitle('Masuk — HEMOSYS')

  return (
    <Container className="py-12 sm:py-16">
      <div className="mx-auto max-w-md">
        <Link
          to="/"
          className="mb-6 inline-flex items-center gap-2 rounded-full text-sm font-semibold text-brand-800 transition-colors hover:text-brand-900"
        >
          <ArrowLeftIcon className="h-4 w-4" />
          Kembali ke beranda
        </Link>

        <Card className="p-6 sm:p-8">
          <Badge tone="warning">Pratinjau</Badge>
          <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-ink">
            Masuk ke HEMOSYS
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            Autentikasi belum diaktifkan pada tahap ini. Formulir di bawah hanya
            memperlihatkan gaya antarmuka dan tidak mengirim data ke mana pun.
          </p>

          <form
            className="mt-6 space-y-4"
            onSubmit={(event) => event.preventDefault()}
          >
            <FormField
              id="login-email"
              label="Email"
              type="email"
              autoComplete="email"
              placeholder="nama@contoh.com"
              hint="Kolom dinonaktifkan pada pratinjau."
              disabled
            />
            <FormField
              id="login-password"
              label="Kata sandi"
              type="password"
              autoComplete="current-password"
              placeholder="Masukkan kata sandi"
              disabled
            />
            <Button type="submit" className="w-full" disabled>
              Masuk
            </Button>
          </form>

          <p className="mt-4 rounded-xl bg-surface-muted px-4 py-3 text-xs leading-relaxed text-muted">
            Jangan memasukkan email atau kata sandi asli. Formulir akan aktif
            setelah autentikasi diimplementasikan.
          </p>

          <div className="mt-6 border-t border-line pt-5 text-sm text-muted">
            Belum punya akun?{' '}
            <Link
              to="/register"
              className="font-semibold text-brand-700 underline-offset-4 hover:underline"
            >
              Lihat halaman registrasi
            </Link>
          </div>
        </Card>
      </div>
    </Container>
  )
}
