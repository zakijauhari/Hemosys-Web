import { useCallback, useEffect, useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import { Badge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { Container } from '../components/ui/Container'
import { FormField } from '../components/ui/FormField'
import {
  CalendarCheckIcon,
  CheckIcon,
  ShieldCheckIcon,
} from '../components/ui/Icons'
import { PageHeader } from '../components/ui/PageHeader'
import { useAuth } from '../features/auth/auth-context'
import {
  getTtdData,
  markTtdTaken,
  saveTtdSchedule,
  TtdApiError,
  unmarkTtdTaken,
  type TtdData,
  type TtdScheduleInput,
} from '../features/ttd/api'
import {
  buildChecklist,
  computeProgress,
  DAY_OPTIONS,
  formatDateId,
  formatTime,
  WEEKDAY_COLUMNS,
  type ChecklistDay,
} from '../features/ttd/checklist'
import { jakartaToday } from '../features/ttd/dates'
import { useDocumentTitle } from '../hooks/useDocumentTitle'

function emptyForm(): TtdScheduleInput {
  return {
    start_date: jakartaToday(),
    preferred_day: 1,
    preferred_time: null,
    instructions: null,
  }
}

function formFromSchedule(schedule: TtdData['schedule']): TtdScheduleInput {
  if (!schedule) return emptyForm()
  return {
    start_date: schedule.start_date,
    preferred_day: schedule.preferred_day,
    preferred_time: schedule.preferred_time
      ? schedule.preferred_time.slice(0, 5)
      : null,
    instructions: schedule.instructions,
  }
}

function dayStatusLabel(day: ChecklistDay): string {
  if (day.status === 'taken') return 'sudah diminum'
  if (day.status === 'due') return 'belum dicatat'
  if (day.status === 'future') return 'belum jatuh tempo'
  return 'bukan hari jadwal'
}

export function TtdChecklistPage() {
  useDocumentTitle('Checklist TTD — SIRANI')

  const { session } = useAuth()
  const token = session?.access_token

  const [data, setData] = useState<TtdData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [form, setForm] = useState<TtdScheduleInput>(emptyForm)
  const [editing, setEditing] = useState(false)
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [busyDate, setBusyDate] = useState<string | null>(null)
  const [showAllHistory, setShowAllHistory] = useState(false)

  const load = useCallback(async () => {
    if (!token) {
      setLoading(false)
      setError('Sesi autentikasi tidak tersedia. Muat ulang halaman.')
      return
    }
    setLoading(true)
    setError(null)
    try {
      const response = await getTtdData(token)
      setData(response)
      setForm(formFromSchedule(response.schedule))
      setEditing(!response.schedule)
    } catch (loadError) {
      setError(
        loadError instanceof TtdApiError
          ? loadError.message
          : 'Gagal memuat checklist TTD.',
      )
    } finally {
      setLoading(false)
    }
  }, [token])

  useEffect(() => {
    void load()
  }, [load])

  const today = jakartaToday()
  const weeks = useMemo(
    () => (data?.schedule ? buildChecklist(data.schedule, data.logs, today) : []),
    [data, today],
  )
  const progress = useMemo(
    () => computeProgress(weeks, today),
    [weeks, today],
  )

  async function submitSchedule(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!token) return
    setSaving(true)
    setFormError(null)
    try {
      const response = await saveTtdSchedule(token, form)
      setData((current) =>
        current
          ? { ...current, schedule: response.schedule }
          : { schedule: response.schedule, logs: [] },
      )
      setEditing(false)
    } catch (saveError) {
      setFormError(
        saveError instanceof TtdApiError
          ? saveError.message
          : 'Jadwal gagal disimpan.',
      )
    } finally {
      setSaving(false)
    }
  }

  async function toggleDay(day: ChecklistDay) {
    if (!token || day.status === 'future' || day.status === 'not_scheduled') {
      return
    }
    setBusyDate(day.date)
    setError(null)
    try {
      if (day.status === 'taken') {
        await unmarkTtdTaken(token, day.date)
        setData((current) =>
          current
            ? {
                ...current,
                logs: current.logs.filter((log) => log.logged_date !== day.date),
              }
            : current,
        )
      } else {
        const response = await markTtdTaken(token, day.date)
        setData((current) =>
          current
            ? {
                ...current,
                logs: [
                  response.log,
                  ...current.logs.filter(
                    (log) => log.logged_date !== day.date,
                  ),
                ],
              }
            : current,
        )
      }
    } catch (toggleError) {
      setError(
        toggleError instanceof TtdApiError
          ? toggleError.message
          : 'Checklist gagal diperbarui.',
      )
    } finally {
      setBusyDate(null)
    }
  }

  if (loading) {
    return (
      <Container className="py-10 sm:py-14">
        <Card role="status" className="p-6 text-sm text-muted">
          Memuat checklist TTD...
        </Card>
      </Container>
    )
  }

  if (!data) {
    return (
      <Container className="py-10 sm:py-14">
        <Card role="alert" className="p-6">
          <p className="text-sm font-semibold text-red-800">
            {error ?? 'Checklist TTD gagal dimuat.'}
          </p>
          <Button className="mt-4" onClick={() => void load()}>
            Coba muat ulang
          </Button>
        </Card>
      </Container>
    )
  }

  const history = showAllHistory ? data.logs : data.logs.slice(0, 12)

  return (
    <Container className="py-10 sm:py-14">
      <PageHeader
        eyebrow="Pemantauan mandiri"
        title="Jadwal Minum Tablet Tambah Darah"
        description="Catat jadwal dan konsumsi TTD sesuai arahan tenaga kesehatan. Checklist ini memantau kelengkapan pencatatan, bukan keberhasilan terapi atau diagnosis."
        badge={<Badge tone="brand">Checklist TTD</Badge>}
      />

      {error ? (
        <Card role="alert" className="mt-6 p-5">
          <p className="text-sm font-semibold text-red-800">{error}</p>
        </Card>
      ) : null}

      <div className="mt-8 grid gap-5 lg:grid-cols-[1.4fr_0.6fr]">
        <div className="space-y-5">
          <Card className="p-5 sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <Badge tone={data.schedule ? 'brand' : 'warning'}>
                  {data.schedule ? 'Jadwal aktif' : 'Jadwal belum diatur'}
                </Badge>
                <h2 className="mt-3 text-xl font-bold text-ink">
                  {data.schedule
                    ? 'Jadwal konsumsi TTD'
                    : 'Atur jadwal konsumsi TTD'}
                </h2>
              </div>
              {data.schedule && !editing ? (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setEditing(true)}
                >
                  Ubah jadwal
                </Button>
              ) : null}
            </div>

            {data.schedule && !editing ? (
              <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
                <div>
                  <dt className="font-semibold text-ink">Tanggal mulai</dt>
                  <dd className="mt-1 text-muted">
                    {formatDateId(data.schedule.start_date)}
                  </dd>
                </div>
                <div>
                  <dt className="font-semibold text-ink">Hari konsumsi</dt>
                  <dd className="mt-1 text-muted">
                    {
                      DAY_OPTIONS.find(
                        (day) => day.value === data.schedule?.preferred_day,
                      )?.label
                    }
                  </dd>
                </div>
                <div>
                  <dt className="font-semibold text-ink">Waktu</dt>
                  <dd className="mt-1 text-muted">
                    {formatTime(data.schedule.preferred_time)}
                  </dd>
                </div>
                <div>
                  <dt className="font-semibold text-ink">Instruksi</dt>
                  <dd className="mt-1 text-muted">
                    {data.schedule.instructions || 'Tidak ada catatan tambahan'}
                  </dd>
                </div>
              </dl>
            ) : (
              <form className="mt-4 space-y-4" onSubmit={submitSchedule}>
                <div className="grid gap-4 sm:grid-cols-2">
                  <FormField
                    id="ttd-start-date"
                    label="Tanggal mulai"
                    type="date"
                    required
                    value={form.start_date}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        start_date: event.target.value,
                      }))
                    }
                  />
                  <div>
                    <label
                      htmlFor="ttd-day"
                      className="mb-1.5 block text-sm font-semibold text-ink"
                    >
                      Hari konsumsi
                    </label>
                    <select
                      id="ttd-day"
                      className="min-h-11 w-full rounded-xl border border-line bg-white px-3.5 py-2.5 text-sm text-ink focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-200"
                      value={form.preferred_day}
                      onChange={(event) =>
                        setForm((current) => ({
                          ...current,
                          preferred_day: Number(event.target.value),
                        }))
                      }
                    >
                      {DAY_OPTIONS.map((day) => (
                        <option key={day.value} value={day.value}>
                          {day.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <FormField
                    id="ttd-time"
                    label="Waktu konsumsi (opsional)"
                    type="time"
                    value={form.preferred_time ?? ''}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        preferred_time: event.target.value || null,
                      }))
                    }
                  />
                  <div className="sm:col-span-2">
                    <label
                      htmlFor="ttd-instructions"
                      className="mb-1.5 block text-sm font-semibold text-ink"
                    >
                      Instruksi dari tenaga kesehatan (opsional)
                    </label>
                    <textarea
                      id="ttd-instructions"
                      className="min-h-24 w-full rounded-xl border border-line bg-white px-3.5 py-2.5 text-sm text-ink focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-200"
                      maxLength={280}
                      value={form.instructions ?? ''}
                      onChange={(event) =>
                        setForm((current) => ({
                          ...current,
                          instructions: event.target.value || null,
                        }))
                      }
                      placeholder="Contoh: minum setelah makan sesuai anjuran petugas."
                    />
                    <p className="mt-1 text-xs text-muted">
                      Jangan menulis dosis baru. Ikuti arahan yang sudah diberikan.
                    </p>
                  </div>
                </div>

                {formError ? (
                  <p role="alert" className="text-sm font-semibold text-red-800">
                    {formError}
                  </p>
                ) : null}

                <div className="flex flex-wrap gap-3">
                  <Button type="submit" disabled={saving}>
                    {saving ? 'Menyimpan...' : 'Simpan jadwal'}
                  </Button>
                  {data.schedule ? (
                    <Button
                      type="button"
                      variant="secondary"
                      onClick={() => {
                        setForm(formFromSchedule(data.schedule))
                        setEditing(false)
                        setFormError(null)
                      }}
                    >
                      Batal
                    </Button>
                  ) : null}
                </div>
              </form>
            )}
          </Card>

          {data.schedule ? (
            <Card className="p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-xl font-bold text-ink">
                    Checklist 4 minggu
                  </h2>
                  <p className="mt-1 text-sm text-muted">
                    Tandai hanya tanggal ketika TTD benar-benar sudah diminum.
                  </p>
                </div>
                <Badge tone={progress.percent === 100 ? 'brand' : 'neutral'}>
                  {progress.percent}% tercatat
                </Badge>
              </div>

              <div className="mt-5 space-y-4">
                {weeks.map((week) => (
                  <div
                    key={week.label}
                    className="rounded-2xl border border-line p-3"
                  >
                    <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted">
                      {week.label}
                    </p>
                    <div className="mt-2 grid grid-cols-7 gap-1.5">
                      {week.days.map((day, index) => {
                        const label = `${formatDateId(day.date)}, ${dayStatusLabel(day)}`
                        const clickable =
                          day.scheduled &&
                          (day.status === 'due' || day.status === 'taken')
                        return (
                          <div
                            key={day.date}
                            className="flex min-w-0 flex-col items-center gap-1"
                          >
                            <span className="text-[10px] font-semibold text-muted">
                              {WEEKDAY_COLUMNS[index]?.label}
                            </span>
                            <button
                              type="button"
                              aria-label={label}
                              aria-pressed={day.status === 'taken'}
                              disabled={!clickable || busyDate === day.date}
                              onClick={() => void toggleDay(day)}
                              className={
                                day.status === 'taken'
                                  ? 'flex h-8 w-8 items-center justify-center rounded-full bg-brand-700 text-white'
                                  : day.status === 'due'
                                    ? 'flex h-8 w-8 items-center justify-center rounded-full border-2 border-brand-500 bg-white text-brand-700'
                                    : day.status === 'future'
                                      ? 'flex h-8 w-8 items-center justify-center rounded-full border border-line bg-surface-muted text-muted'
                                      : 'flex h-8 w-8 items-center justify-center rounded-full text-muted/40'
                              }
                            >
                              {day.status === 'taken' ? (
                                <CheckIcon className="h-4 w-4" />
                              ) : day.status === 'due' ? (
                                <span className="text-xs font-bold">
                                  {day.dayOfMonth}
                                </span>
                              ) : (
                                <span className="text-[10px]">
                                  {day.scheduled ? day.dayOfMonth : '·'}
                                </span>
                              )}
                            </button>
                          </div>
                        )
                      })}
                    </div>
                  </div>
                ))}
              </div>

              <p className="mt-4 text-xs leading-relaxed text-muted">
                Tanggal mendatang dan hari di luar jadwal tidak dapat ditandai.
                Persentase menunjukkan kelengkapan pencatatan, bukan bukti
                keberhasilan terapi atau kesembuhan anemia.
              </p>
            </Card>
          ) : null}
        </div>

        <div className="space-y-5">
          <Card className="p-5">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
              <CalendarCheckIcon className="h-5 w-5" />
            </span>
            <h2 className="mt-3 text-lg font-bold text-ink">Progres</h2>
            <dl className="mt-4 space-y-2 text-sm">
              <div className="flex justify-between gap-3">
                <dt className="text-muted">Sudah dicatat</dt>
                <dd className="font-semibold text-ink">{progress.taken}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-muted">Belum dicatat</dt>
                <dd className="font-semibold text-ink">{progress.pending}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-muted">Jadwal jatuh tempo</dt>
                <dd className="font-semibold text-ink">{progress.due}</dd>
              </div>
            </dl>
            <div
              role="progressbar"
              aria-label="Kelengkapan pencatatan TTD"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={progress.percent}
              className="mt-4 h-2.5 overflow-hidden rounded-full bg-surface-muted"
            >
              <div
                className="h-full rounded-full bg-brand-700"
                style={{ width: `${progress.percent}%` }}
              />
            </div>
          </Card>

          <Card className="p-5">
            <h2 className="text-lg font-bold text-ink">Riwayat checklist</h2>
            {history.length === 0 ? (
              <p className="mt-3 text-sm leading-relaxed text-muted">
                Belum ada tanggal yang ditandai.
              </p>
            ) : (
              <ul className="mt-3 space-y-2 text-sm">
                {history.map((log) => (
                  <li
                    key={log.id}
                    className="flex items-center justify-between gap-3"
                  >
                    <span className="text-muted">
                      {formatDateId(log.logged_date)}
                    </span>
                    <Badge tone={log.status === 'taken' ? 'brand' : 'neutral'}>
                      {log.status === 'taken' ? 'Sudah diminum' : 'Dicatat'}
                    </Badge>
                  </li>
                ))}
              </ul>
            )}
            {data.logs.length > 12 ? (
              <Button
                variant="secondary"
                className="mt-4"
                onClick={() => setShowAllHistory((current) => !current)}
              >
                {showAllHistory ? 'Tampilkan lebih sedikit' : 'Tampilkan semua'}
              </Button>
            ) : null}
          </Card>

          <Card className="border-brand-200 bg-brand-50/60 p-5">
            <div className="flex items-start gap-3">
              <ShieldCheckIcon className="mt-0.5 h-5 w-5 shrink-0 text-brand-700" />
              <p className="text-xs leading-relaxed text-muted">
                Jadwal dan dosis TTD mengikuti arahan tenaga kesehatan atau
                program yang berlaku. Aplikasi ini hanya mencatat, bukan
                menentukan dosis atau menilai keberhasilan terapi.
              </p>
            </div>
          </Card>
        </div>
      </div>
    </Container>
  )
}