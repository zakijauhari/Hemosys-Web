type ErrorLike = {
  code?: unknown
  name?: unknown
  status?: unknown
}

function errorInfo(error: unknown) {
  if (typeof error !== 'object' || error === null) {
    return { code: '', name: '', status: undefined }
  }

  const candidate = error as ErrorLike
  return {
    code: typeof candidate.code === 'string' ? candidate.code : '',
    name: typeof candidate.name === 'string' ? candidate.name : '',
    status:
      typeof candidate.status === 'number' ? candidate.status : undefined,
  }
}

function isRateLimited(error: unknown) {
  const { code, status } = errorInfo(error)
  return status === 429 || code.includes('rate_limit')
}

function isNetworkFailure(error: unknown) {
  const { name, status } = errorInfo(error)
  return status === 0 || name === 'AuthRetryableFetchError'
}

export function isEmailNotConfirmed(error: unknown): boolean {
  return errorInfo(error).code === 'email_not_confirmed'
}

export function getSignInErrorMessage(error: unknown): string {
  const { code } = errorInfo(error)

  if (code === 'email_not_confirmed') {
    return 'Email belum dikonfirmasi. Periksa kotak masuk lalu coba lagi.'
  }

  if (isRateLimited(error)) {
    return 'Terlalu banyak percobaan. Tunggu sebentar lalu coba lagi.'
  }

  if (isNetworkFailure(error)) {
    return 'Tidak dapat terhubung ke layanan autentikasi. Periksa koneksi lalu coba lagi.'
  }

  return 'Email atau kata sandi tidak sesuai.'
}

export function getSignUpErrorMessage(error: unknown): string {
  const { code } = errorInfo(error)

  if (code === 'weak_password') {
    return 'Kata sandi belum memenuhi syarat. Gunakan kata sandi yang lebih kuat.'
  }

  if (isRateLimited(error)) {
    return 'Terlalu banyak percobaan. Tunggu sebentar lalu coba lagi.'
  }

  if (isNetworkFailure(error)) {
    return 'Tidak dapat terhubung ke layanan autentikasi. Periksa koneksi lalu coba lagi.'
  }

  return 'Pendaftaran belum berhasil. Periksa kembali data yang dimasukkan lalu coba lagi.'
}

export function getSignOutErrorMessage(): string {
  return 'Keluar dari akun gagal. Periksa koneksi lalu coba lagi.'
}

export function getResendErrorMessage(error: unknown): string {
  if (isRateLimited(error)) {
    return 'Terlalu banyak permintaan. Tunggu sebentar lalu coba lagi.'
  }
  if (isNetworkFailure(error)) {
    return 'Tidak dapat terhubung ke layanan autentikasi. Periksa koneksi lalu coba lagi.'
  }
  return 'Email konfirmasi belum dapat dikirim ulang. Coba lagi nanti.'
}

export function getPasswordResetErrorMessage(error: unknown): string {
  if (isRateLimited(error)) {
    return 'Terlalu banyak permintaan. Tunggu sebentar lalu coba lagi.'
  }
  if (isNetworkFailure(error)) {
    return 'Tidak dapat terhubung ke layanan autentikasi. Periksa koneksi lalu coba lagi.'
  }
  return 'Permintaan reset belum dapat diproses. Coba lagi nanti.'
}

export function getPasswordUpdateErrorMessage(error: unknown): string {
  const { code } = errorInfo(error)

  if (code === 'same_password') {
    return 'Kata sandi baru tidak boleh sama dengan kata sandi sebelumnya.'
  }
  if (code === 'weak_password') {
    return 'Kata sandi belum memenuhi syarat. Gunakan kata sandi yang lebih kuat.'
  }
  if (isRateLimited(error)) {
    return 'Terlalu banyak permintaan. Tunggu sebentar lalu coba lagi.'
  }
  if (isNetworkFailure(error)) {
    return 'Tidak dapat terhubung ke layanan autentikasi. Periksa koneksi lalu coba lagi.'
  }
  return 'Kata sandi belum dapat diperbarui. Coba lagi nanti.'
}
