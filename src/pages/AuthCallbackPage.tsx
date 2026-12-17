import { useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { Badge } from '../components/ui/Badge'
import { Card } from '../components/ui/Card'
import { Container } from '../components/ui/Container'
import { AuthLoadingScreen } from '../features/auth/AuthLoadingScreen'
import { useAuth } from '../features/auth/auth-context'
import {
  hasAuthRedirectError,
  readAuthRedirect,
} from '../features/auth/auth-callback'
import { isAdminRole, useUserRole } from '../features/auth/role'
import { useDocumentTitle } from '../hooks/useDocumentTitle'

// Halaman tujuan tautan konfirmasi email Supabase. Redirect selalu ke path
// internal yang tetap, bukan parameter dari URL.
export function AuthCallbackPage() {
  useDocumentTitle('Konfirmasi akun - SIRANI')

  const { status } = useAuth()
  const { role, ready } = useUserRole()
  const [redirect] = useState(() => readAuthRedirect())

  if (status === 'loading') return <AuthLoadingScreen />

  if (status === 'authenticated') {
    if (!ready) return <AuthLoadingScreen />
    return <Navigate to={isAdminRole(role) ? '/admin' : '/consent'} replace />
  }

  const expired = hasAuthRedirectError(redirect)
  return (
    <Container className="py-12 sm:py-16">
      <div className="mx-auto max-w-md">
        <Card className="p-6 sm:p-8">
          <Badge tone="brand">Akun</Badge>
          <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-ink">
            Konfirmasi belum berhasil
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-muted">
            {expired
              ? 'Tautan konfirmasi sudah kedaluwarsa atau sudah digunakan. Masuk jika akun sudah aktif, atau daftar ulang jika perlu.'
              : 'Tautan konfirmasi tidak valid. Pastikan kamu membuka tautan terbaru dari email SIRANI.'}
          </p>
          <div className="mt-6 flex flex-col gap-3">
            <Link
              to="/login"
              className="inline-flex h-11 w-full items-center justify-center rounded-full bg-brand-700 px-5 text-sm font-semibold text-white transition-colors hover:bg-brand-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2"
            >
              Ke halaman masuk
            </Link>
            <Link
              to="/register"
              className="inline-flex h-11 w-full items-center justify-center rounded-full border border-line bg-white px-5 text-sm font-semibold text-ink transition-colors hover:border-brand-200 hover:bg-brand-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2"
            >
              Buat akun
            </Link>
          </div>
        </Card>
      </div>
    </Container>
  )
}