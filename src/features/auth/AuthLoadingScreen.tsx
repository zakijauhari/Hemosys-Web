export function AuthLoadingScreen() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex min-h-[60vh] flex-col items-center justify-center gap-4 px-6 py-16 text-center"
    >
      <span
        aria-hidden="true"
        className="h-10 w-10 animate-spin rounded-full border-2 border-brand-200 border-t-brand-700"
      />
      <p className="text-sm font-semibold text-ink">Memeriksa sesi...</p>
      <p className="text-xs text-muted">Mohon tunggu sebentar.</p>
    </div>
  )
}
