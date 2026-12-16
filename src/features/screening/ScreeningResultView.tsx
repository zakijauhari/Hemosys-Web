import { Badge } from '../../components/ui/Badge'
import { Card } from '../../components/ui/Card'
import type {
  ConsistencyWarning,
  InScopeHbAssessment,
  InScopeScreeningResult,
  ScreeningFinding,
  ScreeningResult,
} from './result-contract'

const FINDING_LABELS: Partial<Record<ScreeningFinding, string>> = {
  reported_symptom_cluster:
    'Kamu melaporkan beberapa keluhan yang sering muncul, seperti lelah, lemas, atau pusing.',
  reported_frequent_fatigue: 'Kamu melaporkan sering merasa cepat lelah.',
  reported_frequent_low_energy: 'Kamu melaporkan sering merasa lemas atau kurang bertenaga.',
  reported_frequent_dizziness_or_headache:
    'Kamu melaporkan sering merasa pusing atau sakit kepala.',
  reported_frequent_concentration_difficulty:
    'Kamu melaporkan sering sulit berkonsentrasi saat belajar atau beraktivitas.',
  lower_reported_animal_protein_frequency:
    'Frekuensi makan lauk sumber protein hewani yang kamu laporkan masih rendah.',
  lower_reported_vegetable_or_fruit_frequency:
    'Frekuensi makan sayur atau buah yang kamu laporkan masih rendah.',
  reported_dietary_risk_pattern:
    'Kamu melaporkan pola makan yang perlu diperhatikan, seperti melewatkan makan utama atau membatasi makan.',
  reported_frequent_tea_coffee_near_meals:
    'Kamu melaporkan sering minum teh atau kopi berdekatan dengan waktu makan.',
  reported_irregular_menstruation:
    'Kamu melaporkan siklus menstruasi yang tidak teratur.',
  reported_heavier_or_longer_menstruation:
    'Kamu melaporkan darah menstruasi yang terasa lebih banyak atau berlangsung lebih lama.',
  reported_never_received_ttd:
    'Kamu melaporkan belum pernah menerima Tablet Tambah Darah (TTD).',
  reported_ttd_adherence_gap:
    'Kamu melaporkan belum meminum TTD sesuai anjuran yang diberikan.',
}

const WARNING_LABELS: Partial<Record<ConsistencyWarning, string>> = {
  menstruation_consistency_warning:
    'Jawaban tentang menstruasi (Q2/Q3) perlu diklarifikasi.',
  ttd_consistency_warning:
    'Jawaban tentang TTD (Q16/Q17) perlu diklarifikasi.',
  hb_consistency_warning:
    'Jawaban tentang pemeriksaan Hb (Q18/Q19) perlu diklarifikasi.',
}

const HB_LABELS: Record<InScopeHbAssessment, string> = {
  not_available:
    'Hasil Hb belum tersedia. Ini bukan berarti Hb normal; hasil Hb tidak dapat dinilai.',
  invalid:
    'Nilai Hb yang dimasukkan tidak dapat dibaca. Ini bukan hasil Hb normal dan tidak diinterpretasi.',
  unverified:
    'Hasil Hb belum terkonfirmasi karena Q18 bukan "Ya". Nilai tidak dianggap normal.',
  at_or_above_reference:
    'Hasil Hb berada pada atau di atas ambang rujukan yang dipakai untuk skrining ini.',
  below_reference_mild:
    'Hasil Hb berada di bawah ambang rujukan (kategori ringan secara deskriptif).',
  below_reference_moderate:
    'Hasil Hb berada di bawah ambang rujukan (kategori sedang secara deskriptif).',
  below_reference_severe:
    'Hasil Hb berada di bawah ambang rujukan (kategori berat secara deskriptif).',
}

const DATA_STATUS_LABELS: Record<
  InScopeScreeningResult['data_status'],
  string
> = {
  ready: 'Data wajib sudah lengkap.',
  insufficient: 'Sebagian data wajib belum lengkap; ringkasan mungkin terbatas.',
  contradictory_warning: 'Ada jawaban yang saling bertentangan dan perlu diklarifikasi.',
}

const SUMMARY_LABELS: Record<
  InScopeScreeningResult['screening_summary'],
  string
> = {
  insufficient_data:
    'Data belum lengkap, sehingga ringkasan skrining belum dapat disusun.',
  no_specific_findings:
    'Tidak ada temuan spesifik yang dilaporkan. Ini bukan berarti bebas anemia atau bebas risiko.',
  findings_reported:
    'Ada temuan yang dilaporkan dari jawaban atau hasil Hb.',
}

const FOLLOW_UP_LABELS: Record<
  InScopeScreeningResult['follow_up'],
  string
> = {
  general_education:
    'Lanjutkan edukasi umum tentang gizi seimbang, menstruasi, dan akses layanan kesehatan.',
  discuss_with_health_worker:
    'Diskusikan keluhan atau hasil ini dengan tenaga kesehatan. Ini bukan diagnosis atau keadaan darurat.',
  clinical_assessment_recommended:
    'Sebaiknya lakukan asesmen oleh tenaga kesehatan. Ini bukan instruksi gawat darurat otomatis.',
}

const GENERIC_FINDING =
  'Ada temuan yang belum memiliki penjelasan tampilan pada versi ini. Tanyakan kepada tenaga kesehatan tanpa menebak makna klinisnya.'
const GENERIC_WARNING =
  'Ada catatan konsistensi jawaban yang perlu diklarifikasi.'

function SectionHeading({ children }: { children: string }) {
  return <h3 className="text-base font-bold text-ink">{children}</h3>
}

export function ScreeningResultView({ result }: { result: ScreeningResult }) {
  if (result.scope_status === 'out_of_scope') {
    return (
      <Card role="status" className="border-amber-200 bg-amber-50 p-5">
        <Badge tone="warning">Di luar cakupan</Badge>
        <h2 className="mt-3 text-lg font-bold text-ink">
          Skrining ini tidak dapat dinilai
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-amber-950">
          Usia atau cakupanmu belum masuk program skrining awal ini. HEMOSYS
          tidak menampilkan interpretasi Hb, temuan klinis, atau tindak lanjut
          klinis untuk sesi ini.
        </p>
        <p className="mt-2 text-sm leading-relaxed text-amber-950">
          Ini pesan administratif, bukan hasil diagnosis. Silakan ikuti
          pemeriksaan atau program yang berlaku di sekolah/fasilitas kesehatan.
        </p>
      </Card>
    )
  }

  const findings = result.findings.map((code) => ({
    code,
    label: FINDING_LABELS[code] ?? GENERIC_FINDING,
  }))
  const warnings = result.consistency_warnings.map((code) => ({
    code,
    label: WARNING_LABELS[code] ?? GENERIC_WARNING,
  }))

  return (
    <div className="space-y-5">
      <Card className="border-brand-200 bg-brand-50/60 p-5">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="brand">Hasil skrining awal</Badge>
          <Badge tone="warning">Bukan diagnosis</Badge>
        </div>
        <h2 className="mt-3 text-lg font-bold text-ink">
          Ringkasan skrining
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          Hasil ini merupakan skrining awal faktor risiko, bukan diagnosis
          medis. Hasil tidak dapat memastikan kamu anemia atau bebas anemia.
        </p>
      </Card>

      <Card className="p-5">
        <SectionHeading>Ringkasan</SectionHeading>
        <dl className="mt-3 space-y-3 text-sm">
          <div>
            <dt className="font-semibold text-ink">Kualitas data</dt>
            <dd className="mt-1 leading-relaxed text-muted">
              {DATA_STATUS_LABELS[result.data_status]}
            </dd>
          </div>
          <div>
            <dt className="font-semibold text-ink">Ringkasan temuan</dt>
            <dd className="mt-1 leading-relaxed text-muted">
              {SUMMARY_LABELS[result.screening_summary]}
            </dd>
          </div>
        </dl>
      </Card>

      <Card className="p-5">
        <SectionHeading>Hasil Hemoglobin (Hb)</SectionHeading>
        <p className="mt-3 text-sm leading-relaxed text-muted">
          {HB_LABELS[result.hb_assessment]}
        </p>
        <p className="mt-2 text-xs leading-relaxed text-muted">
          Status kehamilan tidak dinilai dalam skrining ini. Hasil Hb tidak
          menggantikan pemeriksaan tenaga kesehatan.
        </p>
      </Card>

      <Card className="p-5">
        <SectionHeading>Temuan yang dilaporkan</SectionHeading>
        {findings.length === 0 ? (
          <p className="mt-3 text-sm leading-relaxed text-muted">
            Tidak ada temuan spesifik dari jawabanmu. Ini bukan jaminan bebas
            anemia atau bebas risiko.
          </p>
        ) : (
          <ul className="mt-3 space-y-2 text-sm leading-relaxed text-muted">
            {findings.map((finding) => (
              <li key={finding.code} className="flex gap-2">
                <span aria-hidden="true">•</span>
                <span>{finding.label}</span>
              </li>
            ))}
          </ul>
        )}
      </Card>

      {warnings.length > 0 ? (
        <Card className="border-amber-200 bg-amber-50 p-5">
          <SectionHeading>Catatan konsistensi jawaban</SectionHeading>
          <ul className="mt-3 space-y-2 text-sm leading-relaxed text-amber-950">
            {warnings.map((warning) => (
              <li key={warning.code} className="flex gap-2">
                <span aria-hidden="true">•</span>
                <span>{warning.label}</span>
              </li>
            ))}
          </ul>
        </Card>
      ) : null}

      <Card className="p-5">
        <SectionHeading>Tindak lanjut</SectionHeading>
        <p className="mt-3 text-sm leading-relaxed text-muted">
          {FOLLOW_UP_LABELS[result.follow_up]}
        </p>
      </Card>
    </div>
  )
}

export function ScreeningResultStatusNotice({
  status,
}: {
  status: 'not_recorded' | 'unavailable'
}) {
  const message =
    status === 'not_recorded'
      ? 'Sesi ini tidak memiliki hasil skrining tersimpan. HEMOSYS tidak menghitung ulang atau menafsirkan hasil dari jawaban.'
      : 'Hasil skrining tersimpan tidak dapat ditampilkan saat ini. Silakan coba lagi nanti atau tanyakan kepada tenaga kesehatan.'

  return (
    <Card role="status" className="border-amber-200 bg-amber-50 p-5">
      <Badge tone="warning">Hasil tidak tersedia</Badge>
      <p className="mt-3 text-sm leading-relaxed text-amber-950">{message}</p>
      <p className="mt-2 text-xs leading-relaxed text-amber-950">
        HEMOSYS tidak membuat ulang hasil dari jawaban lama.
      </p>
    </Card>
  )
}
