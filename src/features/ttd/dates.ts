// Tanggal kalender TTD memakai zona Asia/Jakarta (WIB = UTC+7, tanpa DST).
// `now` dapat diinjeksi agar pengujian tidak bergantung pada jam berjalan.
export function jakartaToday(now: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now)
}
