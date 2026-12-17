import { useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { Badge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { Container } from '../components/ui/Container'
import { FormField } from '../components/ui/FormField'
import { ArrowLeftIcon } from '../components/ui/Icons'
import { AuthAlert } from '../features/auth/AuthAlert'
import { useAuth } from '../features/auth/auth-context'
import { PasswordField } from '../features/auth/PasswordField'
import { getSafeReturnPath } from '../features/auth/redirect'
import {
  hasErrors,
  normalizeEmail,
  validateLogin,
  type LoginErrors,
  type LoginValues,
} from '../features/auth/validation'
import { useDocumentTitle } from '../hooks/useDocumentTitle'

const initialValues: LoginValues = {
  email: '',
  password: '',
}

export function LoginPage() {
  useDocumentTitle('Masuk - SIRANI')

  const { signIn, resendConfirmation } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const returnTo = getSafeReturnPath(location.state)
  const [values, setValues] = useState<LoginValues>(initialValues)
  const [errors, setErrors] = useState<LoginErrors>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [unconfirmedEmail, setUnconfirmedEmail] = useState<string | null>(null)
  const [resending, setResending] = useState(false)
  const [resendNotice, setResendNotice] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const submittingRef = useRef(false)

  const handleChange =
    (field: keyof LoginValues) => (event: ChangeEvent<HTMLInputElement>) => {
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
    const nextErrors = validateLogin(values)
    setErrors(nextErrors)

    if (hasErrors(nextErrors)) {
      document
        .getElementById(nextErrors.email ? 'login-email' : 'login-password')
        ?.focus()
      setFormError('Periksa kembali isian yang ditandai.')
      return
    }

    submittingRef.current = true
    setSubmitting(true)

    const result = await signIn({
      email: normalizeEmail(values.email),
      password: values.password,
    })

    if (!result.ok) {
      setFormError(result.message)
      setUnconfirmedEmail(result.unconfirmed ? normalizeEmail(values.email) : null)
      setResendNotice(null)
      submittingRef.current = false
      setSubmitting(false)
      return
    }

    // Admin selalu ke dashboard admin; siswi memakai jalur "kembali ke halaman".
    const target =
      result.home === '/admin' ? '/admin' : (returnTo ?? result.home)
    navigate(target, { replace: true })
  }

  async function handleResend() {
    if (!unconfirmedEmail) return
    setResending(true)
    setResendNotice(null)
    const result = await resendConfirmation(unconfirmedEmail)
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
          <Badge tone="brand">Akun</Badge>
          <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-ink">
            Masuk ke SIRANI
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            Gunakan email dan kata sandi akunmu untuk melanjutkan ke ruang
            pengguna.
          </p>

          {returnTo ? (
            <AuthAlert tone="info" className="mt-5">
              Silakan masuk untuk melanjutkan ke halaman yang kamu tuju.
            </AuthAlert>
          ) : null}

          {formError ? (
            <AuthAlert className="mt-5">{formError}</AuthAlert>
          ) : null}

          {unconfirmedEmail ? (
            <div className="mt-5">
              <AuthAlert tone="info">
                Kirim ulang tautan konfirmasi ke{' '}
                <strong className="break-all">{unconfirmedEmail}</strong>. Tautan
                kedaluwarsa bisa dibuka ulang dengan email baru.
              </AuthAlert>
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
          ) : null}

          <form
            noValidate
            onSubmit={handleSubmit}
            aria-busy={submitting}
            className="mt-6"
          >
            <fieldset disabled={submitting} className="space-y-4">
              <FormField
                id="login-email"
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
                id="login-password"
                label="Kata sandi"
                autoComplete="current-password"
                placeholder="Masukkan kata sandi"
                value={values.password}
                error={errors.password}
                onChange={handleChange('password')}
              />
              <Button
                type="submit"
                className="w-full"
                disabled={submitting}
                aria-busy={submitting}
              >
                {submitting ? 'Memproses...' : 'Masuk'}
              </Button>
            </fieldset>
          </form>

          <p className="mt-4 text-sm">
            <Link
              to="/forgot-password"
              className="font-semibold text-brand-700 underline-offset-4 hover:underline"
            >
              Lupa kata sandi?
            </Link>
          </p>

          <div className="mt-6 border-t border-line pt-5 text-sm text-muted">
            Belum punya akun?{' '}
            <Link
              to="/register"
              className="font-semibold text-brand-700 underline-offset-4 hover:underline"
            >
              Buat akun
            </Link>
          </div>
        </Card>
      </div>
    </Container>
  )
}
