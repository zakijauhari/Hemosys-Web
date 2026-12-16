import { educationArticles } from '../education/content'

// Label mengikuti tema katalog rekomendasi; bukan teks klinis baru.
const NEXT_STEP_LABELS: Record<string, string> = {
  'REC-GEN-001':
    'Lanjutkan edukasi umum tentang gizi seimbang, menstruasi, dan akses layanan kesehatan.',
  'REC-GEN-002':
    'Lengkapi data yang belum terisi bila ingin ringkasan yang lebih lengkap.',
  'REC-GEN-003':
    'Ikuti program atau pemeriksaan yang berlaku di sekolah atau fasilitas kesehatan.',
  'REC-DIET-001':
    'Jaga pola makan beragam dengan sumber zat besi dan vitamin C.',
  'REC-DIET-002':
    'Makan teratur dan hindari pembatasan makan yang berlebihan.',
  'REC-TTD-001':
    'Tanyakan informasi program TTD kepada petugas kesehatan atau sekolah.',
  'REC-TTD-002':
    'Klarifikasi riwayat dan cara minum TTD dengan petugas; jangan mengubah dosis sendiri.',
  'REC-HB-001':
    'Tanyakan akses pemeriksaan Hb melalui program yang berlaku; ini bukan anjuran tes pribadi.',
  'REC-HB-002':
    'Tampilkan hasil Hb apa adanya dan diskusikan dengan tenaga kesehatan bila perlu.',
  'REC-CARE-001':
    'Bicarakan keluhan yang berlanjut atau mengganggu dengan tenaga kesehatan.',
  'REC-CARE-002':
    'Diskusikan perdarahan menstruasi yang terasa lebih banyak atau lebih lama dengan tenaga kesehatan.',
  'REC-CARE-003':
    'Diskusikan hasil Hb di bawah referensi dengan tenaga kesehatan.',
  'REC-CARE-004':
    'Lakukan asesmen oleh tenaga kesehatan; ini bukan instruksi gawat darurat otomatis.',
}

export function nextStepLabel(id: string): string | null {
  return NEXT_STEP_LABELS[id] ?? null
}

export interface ExplanationEducationLink {
  slug: string
  title: string
}

export function educationLinkFor(slug: string): ExplanationEducationLink | null {
  const article = educationArticles.find((entry) => entry.slug === slug)
  return article ? { slug: article.slug, title: article.title } : null
}