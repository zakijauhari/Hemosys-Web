import { Link } from 'react-router-dom'
import { Badge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { Container } from '../components/ui/Container'
import { FormField } from '../components/ui/FormField'
import { ArrowLeftIcon } from '../components/ui/Icons'
import { useDocumentTitle } from '../hooks/useDocumentTitle'

export function RegisterPage() {
  useDocumentTitle('Daftar — HEMOSYS')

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
            Buat akun HEMOSYS
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            Registrasi dan alur persetujuan belum aktif. Alur untuk pengguna di
            bawah umur masih menunggu tinjauan kebijakan dan hukum.
          </p>

          <form
            className="mt-6 space-y-4"
            onSubmit={(event) => event.preventDefault()}
          >
            <FormField
              id="register-name"
              label="Nama panggilan"
              type="text"
              autoComplete="nickname"
              placeholder="Nama yang ingin ditampilkan"
              disabled
            />
            <FormField
              id="register-email"
              label="Email"
              type="email"
              autoComplete="email"
              placeholder="nama@contoh.com"
              disabled
            />
            <FormField
              id="register-password"
              label="Kata sandi"
              type="password"
              autoComplete="new-password"
              placeholder="Buat kata sandi"
              hint="Kolom dinonaktifkan pada pratinjau."
              disabled
            />
            <Button type="submit" className="w-full" disabled>
              Daftar
            </Button>
          </form>

          <p className="mt-4 rounded-xl bg-surface-muted px-4 py-3 text-xs leading-relaxed text-muted">
            Jangan memasukkan data pribadi asli. Persetujuan orang tua/wali dan
            pemberitahuan privasi akan ditambahkan sebelum registrasi dibuka.
          </p>

          <div className="mt-6 border-t border-line pt-5 text-sm text-muted">
            Sudah punya akun?{' '}
            <Link
              to="/login"
              className="font-semibold text-brand-700 underline-offset-4 hover:underline"
            >
              Lihat halaman masuk
            </Link>
          </div>
        </Card>
      </div>
    </Container>
  )
}
