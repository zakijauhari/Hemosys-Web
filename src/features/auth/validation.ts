export interface LoginValues {
  email: string
  password: string
}

export interface RegisterValues extends LoginValues {
  displayName: string
  confirmPassword: string
}

export interface ForgotPasswordValues {
  email: string
}

export interface ResetPasswordValues {
  password: string
  confirmPassword: string
}

export type LoginErrors = Partial<Record<keyof LoginValues, string>>
export type RegisterErrors = Partial<Record<keyof RegisterValues, string>>
export type ForgotPasswordErrors = Partial<
  Record<keyof ForgotPasswordValues, string>
>
export type ResetPasswordErrors = Partial<
  Record<keyof ResetPasswordValues, string>
>

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function normalizeEmail(email: string): string {
  return email.trim()
}

function emailFieldError(email: string): string | undefined {
  if (!email) return 'Email wajib diisi.'
  if (email.length > 254 || !EMAIL_PATTERN.test(email)) {
    return 'Masukkan alamat email yang valid.'
  }
  return undefined
}

function newPasswordError(password: string): string | undefined {
  if (!password) return 'Kata sandi wajib diisi.'
  if (password.length < 8) return 'Kata sandi minimal 8 karakter.'
  return undefined
}

export function validateLogin(values: LoginValues): LoginErrors {
  const errors: LoginErrors = {}
  const emailError = emailFieldError(normalizeEmail(values.email))
  if (emailError) errors.email = emailError
  if (!values.password) errors.password = 'Kata sandi wajib diisi.'
  return errors
}

export function validateRegister(values: RegisterValues): RegisterErrors {
  const errors: RegisterErrors = {}
  const displayName = values.displayName.trim()

  if (!displayName) {
    errors.displayName = 'Nama lengkap wajib diisi.'
  } else if (displayName.length > 80) {
    errors.displayName = 'Nama lengkap maksimal 80 karakter.'
  }

  const emailError = emailFieldError(normalizeEmail(values.email))
  if (emailError) errors.email = emailError

  const passwordError = newPasswordError(values.password)
  if (passwordError) errors.password = passwordError

  if (!values.confirmPassword) {
    errors.confirmPassword = 'Ulangi kata sandi untuk konfirmasi.'
  } else if (values.password && values.confirmPassword !== values.password) {
    errors.confirmPassword = 'Konfirmasi kata sandi tidak sama.'
  }

  return errors
}

export function validateForgotPassword(
  values: ForgotPasswordValues,
): ForgotPasswordErrors {
  const errors: ForgotPasswordErrors = {}
  const emailError = emailFieldError(normalizeEmail(values.email))
  if (emailError) errors.email = emailError
  return errors
}

export function validateResetPassword(
  values: ResetPasswordValues,
): ResetPasswordErrors {
  const errors: ResetPasswordErrors = {}
  const passwordError = newPasswordError(values.password)
  if (passwordError) errors.password = passwordError

  if (!values.confirmPassword) {
    errors.confirmPassword = 'Ulangi kata sandi untuk konfirmasi.'
  } else if (values.password && values.confirmPassword !== values.password) {
    errors.confirmPassword = 'Konfirmasi kata sandi tidak sama.'
  }

  return errors
}

export function hasErrors(errors: Record<string, string | undefined>): boolean {
  return Object.values(errors).some(Boolean)
}
