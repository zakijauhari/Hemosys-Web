import { useRef, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { Badge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { Container } from '../components/ui/Container'
import { FormField } from '../components/ui/FormField'
import { ArrowLeftIcon, MailCheckIcon } from '../components/ui/Icons'
import { AuthAlert } from '../features/auth/AuthAlert'
import { useAuth } from '../features/auth/auth-context'
import {
  hasErrors,
  normalizeEmail,
  validateForgotPassword,
  type ForgotPasswordErrors,
} from '../features/auth/validation'
import { useDocumentTitle } from '../hooks/useDocumentTitle'

export function ForgotPasswordPage() {
  useDocumentTitle('Lupa kata sandi - SIRANI')

  const { requestPasswordReset } = useAuth()
  const [email, setEmail] = useState('')
  const [errors, setErrors] = useState<ForgotPasswordErrors>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [sent, setSent] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const submittingRef = useRef(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (submittingRef.current) return

    setFormError(null)
    const nextErrors = validateForgotPassword({ email })
    setErrors(nextErrors)
    if (hasErrors(nextErrors)) {
      document.getElementById('forgot-email')?.focus()
      setFormError('Periksa kembali isian yang ditandai.')
      return
    }

    submittingRef.current = true
    setSubmitting(true)
    try {
      const result = await requestPasswordReset(normalizeEmail(email))
      // Tetap tampilkan pesan generik untuk mencegah enumerasi email; hanya
      // gangguan rate limit/jaringan yang ditampilkan sebagai error.
      if (!result.ok) {
        setFormError(result.message)
        return
      }
      setSent(true)
    } finally {
      submittingRef.current = false
      setSubmitting(false)
    }
  }

  return (
    <Container className="py-12 sm:py-16">
      <div className="mx-auto max-w-md">
        <Link
          to="/login"
          className="mb-6 inline-flex items-center gap-2 rounded-full text-sm font-semibold text-brand-800 transition-colors hover:text-brand-900"
        >
          <ArrowLeftIcon className="h-4 w-4" />
          Kembali ke masuk
        </Link>

        <Card className="p-6 sm:p-8">
          {sent ? (
            <div>
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-50 text-brand-700">
                <MailCheckIcon className="h-6 w-6" />
              </span>
              <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-ink">
                Periksa email kamu
              </h1>
              <p className="mt-3 text-sm leading-relaxed text-muted">
                Jika alamat tersebut terdaftar, kami mengirim tautan untuk
                mengatur ulang kata sandi. Tautan hanya berlaku sesuai
                pengaturan proyek Supabase.
              </p>
              <AuthAlert tone="info" className="mt-5">
                Tidak menerima email? Periksa folder spam atau promosi, lalu
                coba lagi setelah beberapa saat.
              </AuthAlert>
              <Link
                to="/login"
                className="mt-6 inline-flex h-11 w-full items-center justify-center rounded-full bg-brand-700 px-5 text-sm font-semibold text-white transition-colors hover:bg-brand-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2"
              >
                Kembali ke masuk
              </Link>
            </div>
          ) : (
            <div>
              <Badge tone="brand">Akun</Badge>
              <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-ink">
                Lupa kata sandi
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-muted">
                Masukkan email akun. Kami akan mengirim tautan resmi Supabase
                untuk mengatur ulang kata sandi.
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
                    id="forgot-email"
                    label="Email"
                    type="email"
                    autoComplete="email"
                    autoCapitalize="none"
                    spellCheck={false}
                    placeholder="nama@contoh.com"
                    value={email}
                    error={errors.email}
                    onChange={(event) => {
                      setEmail(event.target.value)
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
                    {submitting ? 'Mengirim...' : 'Kirim tautan reset'}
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