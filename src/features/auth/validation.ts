export interface LoginValues {
  email: string
  password: string
}

export interface RegisterValues extends LoginValues {
  displayName: string
  confirmPassword: string
}

export type LoginErrors = Partial<Record<keyof LoginValues, string>>
export type RegisterErrors = Partial<Record<keyof RegisterValues, string>>

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function normalizeEmail(email: string): string {
  return email.trim()
}

export function validateLogin(values: LoginValues): LoginErrors {
  const errors: LoginErrors = {}
  const email = normalizeEmail(values.email)

  if (!email) {
    errors.email = 'Email wajib diisi.'
  } else if (email.length > 254 || !EMAIL_PATTERN.test(email)) {
    errors.email = 'Masukkan alamat email yang valid.'
  }

  if (!values.password) {
    errors.password = 'Kata sandi wajib diisi.'
  }

  return errors
}

export function validateRegister(values: RegisterValues): RegisterErrors {
  const errors: RegisterErrors = {}
  const displayName = values.displayName.trim()
  const email = normalizeEmail(values.email)

  if (!displayName) {
    errors.displayName = 'Nama lengkap wajib diisi.'
  } else if (displayName.length > 80) {
    errors.displayName = 'Nama lengkap maksimal 80 karakter.'
  }

  if (!email) {
    errors.email = 'Email wajib diisi.'
  } else if (email.length > 254 || !EMAIL_PATTERN.test(email)) {
    errors.email = 'Masukkan alamat email yang valid.'
  }

  if (!values.password) {
    errors.password = 'Kata sandi wajib diisi.'
  } else if (values.password.length < 8) {
    errors.password = 'Kata sandi minimal 8 karakter.'
  }

  if (!values.confirmPassword) {
    errors.confirmPassword = 'Ulangi kata sandi untuk konfirmasi.'
  } else if (
    values.password &&
    values.confirmPassword !== values.password
  ) {
    errors.confirmPassword = 'Konfirmasi kata sandi tidak sama.'
  }

  return errors
}

export function hasErrors(errors: Record<string, string | undefined>): boolean {
  return Object.values(errors).some(Boolean)
}
