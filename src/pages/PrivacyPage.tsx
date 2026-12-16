import { Link } from 'react-router-dom'
import { Card } from '../components/ui/Card'
import { Container } from '../components/ui/Container'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { PRIVACY_NOTICE_VERSION } from '../features/privacy/constants'

const dataInventory = [
  {
    title: 'Data akun',
    items: [
      'Alamat email dan nama tampilan yang kamu daftarkan.',
      'Kata sandi disimpan terenkripsi oleh layanan autentikasi, bukan oleh SIRANI.',
    ],
  },
  {
    title: 'Profil',
    items: [
      'Kelompok usia yang kamu pilih sendiri (di bawah 12, 12-15, 16-17, 18 tahun atau lebih).',
      'Status checklist dan jadwal TTD yang kamu catat.',
    ],
  },
  {
    title: 'Skrining',
    items: [
      'Jawaban 20 pertanyaan skrining dan hasil evaluasi server-side.',
      'Angka Hb hanya jika kamu memasukkannya sendiri.',
    ],
  },
  {
    title: 'Persetujuan dan audit',
    items: [
      'Catatan versi notis, tujuan persetujuan, waktu, dan kelompok usia saat menyetujui.',
      'Log audit untuk tindakan administratif dan penghapusan akun.',
    ],
  },
]

export function PrivacyPage() {
  useDocumentTitle('Kebijakan Privasi - SIRANI')

  return (
    <Container className="py-10 sm:py-14">
      <div className="mx-auto max-w-3xl">
        <p className="inline-flex rounded-full border border-amber-300 bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800">
          Draft untuk peninjauan institusi dan hukum. Belum final.
        </p>
        <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">
          Kebijakan Privasi SIRANI
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-muted">
          Halaman ini menjelaskan data apa yang diproses SIRANI, untuk apa, dan
          pilihan yang kamu miliki. Versi dokumen draft ini adalah{' '}
          <span className="font-mono text-xs text-ink">
            {PRIVACY_NOTICE_VERSION}
          </span>
          . Isi dapat berubah sebelum peluncuran publik.
        </p>

        <Card className="mt-8 border-amber-200 bg-amber-50 p-5">
          <h2 className="text-base font-semibold text-amber-900">
            Ringkasan singkat
          </h2>
          <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-amber-900/90">
            <li>Data kesehatan hanya diproses setelah kamu memberi persetujuan.</li>
            <li>
              Keputusan skrining dibuat oleh aturan deterministik di server,
              bukan oleh AI generatif.
            </li>
            <li>
              Jika penjelasan AI diaktifkan nanti, hanya ringkasan temuan
              non-identitas yang dikirim ke penyedia AI, dan itu butuh
              persetujuan terpisah.
            </li>
            <li>
              Persetujuan wali untuk pengguna 12-15 tahun belum tersedia dan
              masih ditinjau. Jangan gunakan data kesehatan nyata.
            </li>
          </ul>
        </Card>

        <section className="mt-10 space-y-4">
          <h2 className="text-xl font-semibold text-ink">Data yang diproses</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            {dataInventory.map((group) => (
              <div
                key={group.title}
                className="rounded-card border border-line bg-white p-4"
              >
                <h3 className="text-sm font-semibold text-ink">{group.title}</h3>
                <ul className="mt-2 list-disc space-y-1 pl-4 text-sm leading-relaxed text-muted">
                  {group.items.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>

        <section className="mt-10 space-y-3">
          <h2 className="text-xl font-semibold text-ink">Tujuan pemrosesan</h2>
          <ul className="list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-muted">
            <li>Menjalankan akun dan fitur edukasi, skrining, serta checklist TTD.</li>
            <li>Menghitung hasil skrining secara deterministik dan menampilkan riwayatmu.</li>
            <li>Meminta dan mencatat persetujuan sesuai versi notis yang berlaku.</li>
            <li>Memenuhi kebutuhan keamanan, audit, dan dukungan penghapusan akun.</li>
          </ul>
        </section>

        <section className="mt-10 space-y-3">
          <h2 className="text-xl font-semibold text-ink">Persetujuan</h2>
          <p className="text-sm leading-relaxed text-muted">
            Ada dua persetujuan wajib sebelum data kesehatan diproses:
            penggunaan layanan dan pemrosesan data kesehatan. Keduanya dicatat
            di server bersama versi notis, waktu, dan kelompok usia. Kamu dapat
            melihat status persetujuan di halaman{' '}
            <Link to="/consent" className="font-semibold text-brand-700 underline">
              Persetujuan Privasi
            </Link>
            .
          </p>
          <p className="text-sm leading-relaxed text-muted">
            Persetujuan AI untuk penjelasan bersifat terpisah dan belum
            diaktifkan. Mencatat persetujuan mandiri tidak menggantikan
            persetujuan wali bila kamu berusia di bawah 16 tahun.
          </p>
        </section>

        <section className="mt-10 space-y-3">
          <h2 className="text-xl font-semibold text-ink">Penyimpanan dan retensi</h2>
          <p className="text-sm leading-relaxed text-muted">
            Data disimpan pada infrastruktur Supabase yang dipakai SIRANI.
            Kebijakan retensi resmi, termasuk jadwal penghapusan dan masa simpan
            cadangan, belum ditetapkan. Nilai default saat ini adalah menyimpan
            data selama akun aktif, lalu menghapusnya ketika penghapusan akun
            selesai diproses. Detailnya akan diperbarui di halaman ini setelah
            diputuskan.
          </p>
        </section>

        <section className="mt-10 space-y-3">
          <h2 className="text-xl font-semibold text-ink">Pemrosesan AI</h2>
          <p className="text-sm leading-relaxed text-muted">
            Penjelasan hasil skrining saat ini dibuat secara deterministik oleh
            aturan server, tanpa AI generatif. Jika kamu memberi persetujuan AI
            yang bersifat opsional, dan fitur AI diaktifkan oleh pengelola,
            temuan skrining terstruktur yang sudah terlabel akan dikirim ke
            penyedia layanan AI eksternal (TokenHarbor) untuk disusun menjadi
            penjelasan edukatif. Data yang dikirim: kode dan deskripsi temuan,
            status Hb (hanya bila kamu mengisinya), arah tindak lanjut, dan
            kelompok usia. Nama, email, ID pengguna, dan jawaban mentah
            kuesioner tidak dikirim.
          </p>
          <p className="text-sm leading-relaxed text-muted">
            Lokasi pemrosesan penyedia, masa retensi di sisi penyedia, dan
            jaminan kontraktual penyedia belum diverifikasi dan akan
            dilengkapi sebelum fitur diaktifkan. Persetujuan AI dapat ditarik
            kapan saja; setelah ditarik, penjelasan kembali dibuat secara
            deterministik.
          </p>
        </section>

        <section className="mt-10 space-y-3">
          <h2 className="text-xl font-semibold text-ink">Penghapusan dan hakmu</h2>
          <ul className="list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-muted">
            <li>Kamu dapat melihat dan memperbarui kelompok usia di halaman Profil.</li>
            <li>
              Permintaan penghapusan akun diajukan dari halaman Profil,
              memerlukan autentikasi ulang, dan diproses bertahap.
            </li>
            <li>
              Cadangan infrastruktur dapat menyimpan salinan untuk sementara
              setelah penghapusan. Masa simpannya belum ditetapkan.
            </li>
          </ul>
        </section>

        <section className="mt-10 space-y-3">
          <h2 className="text-xl font-semibold text-ink">Anak dan wali</h2>
          <p className="text-sm leading-relaxed text-muted">
            SIRANI tidak ditujukan untuk anak di bawah 12 tahun. Untuk usia
            12-15 tahun, alur persetujuan wali belum tersedia, sehingga layanan
            ini belum boleh dipakai untuk data kesehatan nyata. Hal ini dicatat
            sebagai keputusan yang masih terbuka.
          </p>
        </section>

        <section className="mt-10 space-y-3">
          <h2 className="text-xl font-semibold text-ink">Keamanan</h2>
          <p className="text-sm leading-relaxed text-muted">
            SIRANI memakai autentikasi Supabase dan aturan akses berbasis baris.
            Data setiap pengguna hanya dapat dibaca oleh pemilik akun melalui
            API server. Detail teknis ada pada dokumentasi keamanan repositori.
          </p>
        </section>

        <section className="mt-10 space-y-3">
          <h2 className="text-xl font-semibold text-ink">Kontak pengelola</h2>
          <p className="text-sm leading-relaxed text-muted">
            Kontak pengelola data dan mekanisme pengaduan belum ditetapkan.
            Halaman ini akan diperbarui sebelum peluncuran publik.
          </p>
        </section>

        <p className="mt-10 border-t border-line pt-6 text-xs leading-relaxed text-muted">
          Dokumen draft. Bukan klaim kepatuhan terhadap peraturan perlindungan
          data tertentu; peninjauan oleh institusi dan penasihat hukum masih
          diperlukan.
        </p>
      </div>
    </Container>
  )
}