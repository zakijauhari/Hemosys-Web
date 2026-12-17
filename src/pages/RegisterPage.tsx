import { useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Badge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { Container } from '../components/ui/Container'
import { FormField } from '../components/ui/FormField'
import { ArrowLeftIcon, MailCheckIcon } from '../components/ui/Icons'
import { AuthAlert } from '../features/auth/AuthAlert'
import { useAuth } from '../features/auth/auth-context'
import { PasswordField } from '../features/auth/PasswordField'
import {
  hasErrors,
  normalizeEmail,
  validateRegister,
  type RegisterErrors,
  type RegisterValues,
} from '../features/auth/validation'
import { useDocumentTitle } from '../hooks/useDocumentTitle'

const initialValues: RegisterValues = {
  displayName: '',
  email: '',
  password: '',
  confirmPassword: '',
}

export function RegisterPage() {
  useDocumentTitle('Daftar - SIRANI')

  const { signUp, resendConfirmation } = useAuth()
  const navigate = useNavigate()
  const [values, setValues] = useState<RegisterValues>(initialValues)
  const [errors, setErrors] = useState<RegisterErrors>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [confirmationEmail, setConfirmationEmail] = useState<string | null>(null)
  const [resending, setResending] = useState(false)
  const [resendNotice, setResendNotice] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const submittingRef = useRef(false)

  const handleChange =
    (field: keyof RegisterValues) => (event: ChangeEvent<HTMLInputElement>) => {
      const value = event.target.value
      setValues((current) => ({ ...current, [field]: value }))
      setErrors((current) =>
        current[field] ? { ...current, [field]: undefined } : current,
      )
      setFormError(null)
    }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (submittingRef.current) return

    setFormError(null)
    const nextErrors = validateRegister(values)
    setErrors(nextErrors)

    if (hasErrors(nextErrors)) {
      const firstInvalidId = nextErrors.displayName
        ? 'register-name'
        : nextErrors.email
          ? 'register-email'
          : nextErrors.password
            ? 'register-password'
            : 'register-password-confirmation'
      document.getElementById(firstInvalidId)?.focus()
      setFormError('Periksa kembali isian yang ditandai.')
      return
    }

    const email = normalizeEmail(values.email)
    submittingRef.current = true
    setSubmitting(true)

    const result = await signUp({
      displayName: values.displayName.trim(),
      email,
      password: values.password,
    })

    if (!result.ok) {
      setFormError(result.message)
      submittingRef.current = false
      setSubmitting(false)
      return
    }

    if (result.requiresEmailConfirmation) {
      setValues(initialValues)
      setErrors({})
      setConfirmationEmail(email)
      submittingRef.current = false
      setSubmitting(false)
      return
    }

    navigate('/consent', { replace: true })
  }

  async function handleResend() {
    if (!confirmationEmail) return
    setResending(true)
    setResendNotice(null)
    const result = await resendConfirmation(confirmationEmail)
    setResendNotice(
      result.ok
        ? 'Email konfirmasi baru sudah dikirim. Periksa kotak masuk dan folder spam.'
        : result.message,
    )
    setResending(false)
  }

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
          {confirmationEmail ? (
            <div>
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-50 text-brand-700">
                <MailCheckIcon className="h-6 w-6" />
              </span>
              <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-ink">
                Periksa email kamu
              </h1>
              <p className="mt-3 text-sm leading-relaxed text-muted">
                Kami mengirim tautan konfirmasi ke{' '}
                <strong className="break-all font-semibold text-ink">
                  {confirmationEmail}
                </strong>
                . Buka tautan tersebut sebelum masuk ke SIRANI.
              </p>
              <AuthAlert tone="info" className="mt-5">
                Jika email belum muncul, periksa folder spam atau promosi.
                Tautan konfirmasi hanya berlaku sesuai pengaturan proyek
                Supabase.
              </AuthAlert>
              <Link
                to="/login"
                className="mt-6 inline-flex h-11 w-full items-center justify-center rounded-full bg-brand-700 px-5 text-sm font-semibold text-white transition-colors hover:bg-brand-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2"
              >
                Ke halaman masuk
              </Link>
              <Button
                type="button"
                variant="secondary"
                className="mt-3 w-full"
                disabled={resending}
                aria-busy={resending}
                onClick={() => void handleResend()}
              >
                {resending ? 'Mengirim...' : 'Kirim ulang email konfirmasi'}
              </Button>
              {resendNotice ? (
                <p className="mt-2 text-sm leading-relaxed text-muted">
                  {resendNotice}
                </p>
              ) : null}
            </div>
          ) : (
            <div>
              <Badge tone="brand">Akun baru</Badge>
              <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-ink">
                Buat akun SIRANI
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-muted">
                Daftar dengan email aktif. Data akun hanya dipakai untuk
                mengakses fitur SIRANI.
              </p>

              {formError ? (
                <AuthAlert className="mt-5">{formError}</AuthAlert>
              ) : null}

              <form
                noValidate
                onSubmit={handleSubmit}
                aria-busy={submitting}
                className="mt-6"
              >
                <fieldset disabled={submitting} className="space-y-4">
                  <FormField
                    id="register-name"
                    label="Nama lengkap"
                    type="text"
                    autoComplete="name"
                    placeholder="Nama lengkap"
                    maxLength={80}
                    value={values.displayName}
                    error={errors.displayName}
                    onChange={handleChange('displayName')}
                  />
                  <FormField
                    id="register-email"
                    label="Email"
                    type="email"
                    autoComplete="email"
                    autoCapitalize="none"
                    spellCheck={false}
                    placeholder="nama@contoh.com"
                    value={values.email}
                    error={errors.email}
                    onChange={handleChange('email')}
                  />
                  <PasswordField
                    id="register-password"
                    label="Kata sandi"
                    autoComplete="new-password"
                    placeholder="Buat kata sandi"
                    hint="Minimal 8 karakter."
                    value={values.password}
                    error={errors.password}
                    onChange={handleChange('password')}
                  />
                  <PasswordField
                    id="register-password-confirmation"
                    label="Konfirmasi kata sandi"
                    autoComplete="new-password"
                    placeholder="Ulangi kata sandi"
                    value={values.confirmPassword}
                    error={errors.confirmPassword}
                    onChange={handleChange('confirmPassword')}
                  />
                  <Button
                    type="submit"
                    className="w-full"
                    disabled={submitting}
                    aria-busy={submitting}
                  >
                    {submitting ? 'Memproses...' : 'Daftar'}
                  </Button>
                </fieldset>
              </form>

              <p className="mt-4 rounded-xl bg-surface-muted px-4 py-3 text-xs leading-relaxed text-muted">
                Setelah masuk, kamu akan diminta membaca dan menyetujui{' '}
                <Link
                  to="/privacy"
                  className="font-semibold text-brand-700 underline-offset-4 hover:underline"
                >
                  Kebijakan Privasi
                </Link>{' '}
                sebelum data kesehatan diproses. Catatan: alur persetujuan wali
                untuk pengguna 12-15 tahun belum tersedia, sehingga pendaftaran
                ini belum disiapkan untuk peluncuran publik.
              </p>

              <div className="mt-6 border-t border-line pt-5 text-sm text-muted">
                Sudah punya akun?{' '}
                <Link
                  to="/login"
                  className="font-semibold text-brand-700 underline-offset-4 hover:underline"
                >
                  Masuk
                </Link>
              </div>
            </div>
          )}
        </Card>
      </div>
    </Container>
  )
}
