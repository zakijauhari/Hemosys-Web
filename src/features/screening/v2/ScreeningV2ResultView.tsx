import { Card } from '../../../components/ui/Card'
import type { ScreeningV2Result } from './result-contract'

// Tampilan hasil skrining v2. Mengikuti urutan PDF: penjelasan -> faktor ->
// edukasi -> anjuran -> catatan penting. Tidak menampilkan skor/kategori risiko
// atau klaim diagnosis.
export function ScreeningV2ResultView({
  result,
  narrative,
}: {
  result: ScreeningV2Result
  narrative?: string
}) {
  const neutral =
    'Berdasarkan jawaban yang diberikan, belum ada faktor tertentu yang dapat diidentifikasi.'
  const factorCount = result.factors_to_consider.length
  const summary =
    narrative && narrative.trim()
      ? narrative
      : factorCount === 0
        ? neutral
        : `Terdapat ${factorCount} faktor yang perlu diperhatikan berdasarkan jawaban yang diberikan.`

  return (
    <div className="space-y-5">
      <Card className="p-5">
        <h2 className="text-lg font-bold text-ink">Penjelasan hasil skrining</h2>
        <p className="mt-2 text-sm leading-relaxed text-ink">{summary}</p>
      </Card>

      <Card className="p-5">
        <h2 className="text-lg font-bold text-ink">
          Faktor yang perlu diperhatikan
        </h2>
        {result.factors_to_consider.length === 0 ? (
          <p className="mt-2 text-sm leading-relaxed text-muted">{neutral}</p>
        ) : (
          <ul className="mt-3 space-y-3 text-sm leading-relaxed text-ink">
            {result.factors_to_consider.map((factor) => (
              <li key={factor.factor_id}>
                <p className="font-semibold">{factor.label}</p>
                {factor.notes.length > 0 ? (
                  <p className="mt-1 text-muted">{factor.notes.join(' ')}</p>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card className="p-5">
        <h2 className="text-lg font-bold text-ink">Edukasi</h2>
        {result.education.length === 0 ? (
          <p className="mt-2 text-sm leading-relaxed text-muted">
            Belum ada materi edukasi khusus dari jawaban ini.
          </p>
        ) : (
          <ul className="mt-2 list-disc space-y-2 pl-5 text-sm leading-relaxed text-muted">
            {result.education.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        )}
      </Card>

      <Card className="p-5">
        <h2 className="text-lg font-bold text-ink">
          Anjuran konsultasi/pemeriksaan
        </h2>
        {result.follow_up.length === 0 ? (
          <p className="mt-2 text-sm leading-relaxed text-muted">
            Belum ada anjuran khusus dari jawaban ini.
          </p>
        ) : (
          <ul className="mt-2 list-disc space-y-2 pl-5 text-sm leading-relaxed text-muted">
            {result.follow_up.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        )}
      </Card>

      <Card className="p-5">
        <h2 className="text-lg font-bold text-ink">Catatan penting</h2>
        <ul className="mt-2 list-disc space-y-2 pl-5 text-sm leading-relaxed text-muted">
          {result.notes.map((note) => (
            <li key={note}>{note}</li>
          ))}
        </ul>
      </Card>
    </div>
  )
}