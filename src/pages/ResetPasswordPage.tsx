import { useRef, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { Badge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { Container } from '../components/ui/Container'
import { AuthAlert } from '../features/auth/AuthAlert'
import { AuthLoadingScreen } from '../features/auth/AuthLoadingScreen'
import { PasswordField } from '../features/auth/PasswordField'
import { useAuth } from '../features/auth/auth-context'
import {
  hasAuthRedirectError,
  readAuthRedirect,
} from '../features/auth/auth-callback'
import {
  hasErrors,
  validateResetPassword,
  type ResetPasswordErrors,
  type ResetPasswordValues,
} from '../features/auth/validation'
import { useDocumentTitle } from '../hooks/useDocumentTitle'

const initialValues: ResetPasswordValues = {
  password: '',
  confirmPassword: '',
}

export function ResetPasswordPage() {
  useDocumentTitle('Atur ulang kata sandi - SIRANI')

  const { status, updatePassword } = useAuth()
  const [redirect] = useState(() => readAuthRedirect())
  const [values, setValues] = useState(initialValues)
  const [errors, setErrors] = useState<ResetPasswordErrors>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const submittingRef = useRef(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (submittingRef.current) return

    setFormError(null)
    const nextErrors = validateResetPassword(values)
    setErrors(nextErrors)
    if (hasErrors(nextErrors)) {
      document
        .getElementById(
          nextErrors.password ? 'reset-password' : 'reset-password-confirmation',
        )
        ?.focus()
      setFormError('Periksa kembali isian yang ditandai.')
      return
    }

    submittingRef.current = true
    setSubmitting(true)
    try {
      const result = await updatePassword(values.password)
      if (!result.ok) {
        setFormError(result.message)
        return
      }
      setValues(initialValues)
      setSuccess(true)
    } finally {
      submittingRef.current = false
      setSubmitting(false)
    }
  }

  if (status === 'loading') return <AuthLoadingScreen />

  if (status !== 'authenticated') {
    const expired = hasAuthRedirectError(redirect)
    return (
      <Container className="py-12 sm:py-16">
        <div className="mx-auto max-w-md">
          <Card className="p-6 sm:p-8">
            <Badge tone="brand">Akun</Badge>
            <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-ink">
              Tautan reset tidak berlaku
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-muted">
              {expired
                ? 'Tautan pemulihan sudah kedaluwarsa atau sudah digunakan. Minta tautan baru untuk melanjutkan.'
                : 'Buka tautan pemulihan dari email, atau minta tautan baru jika belum menerimanya.'}
            </p>
            <div className="mt-6 flex flex-col gap-3">
              <Link
                to="/forgot-password"
                className="inline-flex h-11 w-full items-center justify-center rounded-full bg-brand-700 px-5 text-sm font-semibold text-white transition-colors hover:bg-brand-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2"
              >
                Minta tautan baru
              </Link>
              <Link
                to="/login"
                className="inline-flex h-11 w-full items-center justify-center rounded-full border border-line bg-white px-5 text-sm font-semibold text-ink transition-colors hover:border-brand-200 hover:bg-brand-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2"
              >
                Kembali ke masuk
              </Link>
            </div>
          </Card>
        </div>
      </Container>
    )
  }

  return (
    <Container className="py-12 sm:py-16">
      <div className="mx-auto max-w-md">
        <Card className="p-6 sm:p-8">
          {success ? (
            <div>
              <Badge tone="brand">Berhasil</Badge>
              <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-ink">
                Kata sandi diperbarui
              </h1>
              <p className="mt-3 text-sm leading-relaxed text-muted">
                Kata sandi akunmu sudah diganti. Kamu dapat melanjutkan ke
                dashboard.
              </p>
              <Link
                to="/dashboard"
                className="mt-6 inline-flex h-11 w-full items-center justify-center rounded-full bg-brand-700 px-5 text-sm font-semibold text-white transition-colors hover:bg-brand-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2"
              >
                Lanjut ke dashboard
              </Link>
            </div>
          ) : (
            <div>
              <Badge tone="brand">Akun</Badge>
              <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-ink">
                Atur ulang kata sandi
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-muted">
                Buat kata sandi baru untuk akunmu. Minimal 8 karakter.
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
                  <PasswordField
                    id="reset-password"
                    label="Kata sandi baru"
                    autoComplete="new-password"
                    placeholder="Kata sandi baru"
                    hint="Minimal 8 karakter."
                    value={values.password}
                    error={errors.password}
                    onChange={(event) => {
                      setValues((current) => ({
                        ...current,
                        password: event.target.value,
                      }))
                      setErrors({})
                      setFormError(null)
                    }}
                  />
                  <PasswordField
                    id="reset-password-confirmation"
                    label="Konfirmasi kata sandi baru"
                    autoComplete="new-password"
                    placeholder="Ulangi kata sandi baru"
                    value={values.confirmPassword}
                    error={errors.confirmPassword}
                    onChange={(event) => {
                      setValues((current) => ({
                        ...current,
                        confirmPassword: event.target.value,
                      }))
                      setErrors({})
                      setFormError(null)
                    }}
                  />
                  <Button
                    type="submit"
                    className="w-full"
                    disabled={submitting}
                    aria-busy={submitting}
                  >
                    {submitting ? 'Menyimpan...' : 'Simpan kata sandi baru'}
                  </Button>
                </fieldset>
              </form>
            </div>
          )}
        </Card>
      </div>
    </Container>
  )
}