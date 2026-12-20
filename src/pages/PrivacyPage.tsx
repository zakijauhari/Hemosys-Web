import { Link } from 'react-router-dom'
import { Card } from '../components/ui/Card'
import { Container } from '../components/ui/Container'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { PRIVACY_NOTICE_VERSION } from '../features/privacy/constants'

const dataGroups = [
  {
    title: 'Data akun',
    items: [
      'Alamat email dan nama tampilan yang kamu daftarkan.',
      'Kredensial akun (kata sandi) dikelola oleh Supabase Auth; SIRANI tidak menyimpan kata sandi dalam bentuk terbaca.',
    ],
  },
  {
    title: 'Data profil',
    items: [
      'Kelompok usia yang kamu pilih sendiri (di bawah 12, 12–15, 16–17, atau 18 tahun atau lebih).',
      'Dipakai sebagai konteks pencatatan persetujuan, bukan untuk menentukan diagnosis.',
    ],
  },
  {
    title: 'Jawaban skrining (30 pertanyaan)',
    items: [
      'Jawaban 30 pertanyaan skrining V2 dalam 7 kelompok indikator, termasuk jawaban “Tidak ingin menjawab” bila kamu memilihnya.',
      'Usia saat menstruasi pertama (angka) atau pilihan “Belum menstruasi”, bila kamu mengisinya.',
    ],
  },
  {
    title: 'Hasil skrining',
    items: [
      'Faktor yang perlu diperhatikan beserta bukti jawaban, edukasi, anjuran konsultasi/pemeriksaan, dan catatan — dihitung oleh Rule Engine deterministik di server.',
      'Riwayat skrining: waktu pengisian, jawaban, dan hasil tersimpan.',
    ],
  },
  {
    title: 'Penjelasan hasil',
    items: [
      'Saat ini penjelasan dibuat otomatis (deterministik) dari hasil Rule Engine. Penjelasan AI tidak diaktifkan di Production.',
      'Jika AI diaktifkan di kemudian hari, hanya data minimum (lihat bagian Pemrosesan AI) yang dikirim dan membutuhkan persetujuan terpisah.',
    ],
  },
  {
    title: 'Jadwal & checklist TTD',
    items: [
      'Jadwal konsumsi Tablet Tambah Darah (tanggal mulai, hari, waktu opsional, catatan instruksi opsional).',
      'Catatan konsumsi TTD (tanggal, status sudah diminum/dilewati, catatan opsional).',
    ],
  },
  {
    title: 'Persetujuan & audit',
    items: [
      'Catatan persetujuan: tujuan (service, health_data, ai_explanation), status, versi notis, waktu, aktor, metode, dan kelompok usia saat menyetujui.',
      'Log audit tindakan administratif (tanpa jawaban skrining atau data kesehatan mentah) dan catatan permintaan penghapusan akun.',
    ],
  },
]

export function PrivacyPage() {
  useDocumentTitle('Kebijakan Privasi - SIRANI')

  return (
    <Container className="py-10 sm:py-14">
      <div className="mx-auto max-w-3xl">
        <p className="inline-flex rounded-full border border-amber-300 bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800">
          Privacy Notice v2 — informasi yang belum tersedia ditandai secara jelas.
        </p>
        <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">
          Kebijakan Privasi SIRANI
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-muted">
          Halaman ini menjelaskan data apa yang diproses SIRANI (Sistem
          Informasi Skrining Anemia Remaja Putri), untuk apa, siapa yang
          memproses, dan pilihan yang kamu miliki. Versi dokumen ini adalah{' '}
          <span className="font-mono text-xs text-ink">
            {PRIVACY_NOTICE_VERSION}
          </span>
          . Informasi yang belum tersedia ditandai sebagai belum ditetapkan; identitas, kontak, retensi, atau prosedur hukum tidak diisi tanpa sumber resmi.
        </p>

        <Card className="mt-8 border-amber-200 bg-amber-50 p-5">
          <h2 className="text-base font-semibold text-amber-900">
            Ringkasan singkat
          </h2>
          <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-amber-900/90">
            <li>
              Data kesehatan hanya diproses setelah kamu memberi persetujuan
              penggunaan layanan dan pemrosesan data kesehatan.
            </li>
            <li>
              Hasil skrining dibuat oleh aturan deterministik di server
              berdasarkan 30 jawaban kuesioner. Hasil ini bukan diagnosis dan
              tidak memberi skor atau kategori risiko.
            </li>
            <li>
              Penjelasan AI saat ini <strong>dinonaktifkan</strong> di
              Production. Jika diaktifkan nanti, dibutuhkan persetujuan
              terpisah yang bersifat opsional dan dapat ditarik.
            </li>
            <li>
              Persetujuan orang tua/wali untuk pengguna usia 12–15 tahun belum
              diimplementasikan dan masih memerlukan keputusan serta tinjauan
              hukum.
            </li>
          </ul>
        </Card>

        <section className="mt-10 space-y-3">
          <h2 className="text-xl font-semibold text-ink">
            1. Identitas pengelola dan tujuan SIRANI
          </h2>
          <p className="text-sm leading-relaxed text-muted">
            SIRANI adalah platform edukasi dan skrining awal untuk membantu
            remaja putri mengenali faktor yang perlu diperhatikan terkait
            anemia, membaca edukasi, serta mencatat konsumsi Tablet Tambah
            Darah (TTD). SIRANI bukan alat diagnosis.
          </p>
          <p className="text-sm leading-relaxed text-muted">
            Identitas resmi pengelola data, alamat, dan kontak pengaduan belum tersedia pada versi notice ini. Informasi ini tidak diisi tanpa penetapan resmi dan akan dicantumkan saat tersedia. SIRANI tidak meminta kamu mengirim data pribadi melalui kanal yang tidak resmi.
          </p>
        </section>

        <section className="mt-10 space-y-3">
          <h2 className="text-xl font-semibold text-ink">
            2. Kategori data yang dikumpulkan
          </h2>
          <div className="grid gap-4 sm:grid-cols-2">
            {dataGroups.map((group) => (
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
          <h2 className="text-xl font-semibold text-ink">
            3. Tujuan penggunaan data
          </h2>
          <ul className="list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-muted">
            <li>Menjalankan akun, autentikasi, dan fitur edukasi SIRANI.</li>
            <li>
              Menyimpan jawaban 30 pertanyaan dan menghitung hasil skrining
              secara deterministik (faktor yang perlu diperhatikan, edukasi,
              anjuran).
            </li>
            <li>
              Menampilkan riwayat dan detail skrining milikmu sendiri serta
              penjelasan hasil.
            </li>
            <li>
              Menyimpan jadwal dan catatan konsumsi TTD yang kamu buat untuk
              fitur checklist.
            </li>
            <li>
              Meminta, mencatat, dan menampilkan status persetujuan sesuai
              versi notis yang berlaku.
            </li>
            <li>
              Menjaga keamanan, audit tindakan administratif, dan memproses
              permintaan penghapusan akun.
            </li>
          </ul>
        </section>

        <section className="mt-10 space-y-3">
          <h2 className="text-xl font-semibold text-ink">
            4. Pihak ketiga dan pemroses data
          </h2>
          <ul className="list-disc space-y-2 pl-5 text-sm leading-relaxed text-muted">
            <li>
              <strong className="text-ink">Supabase</strong> — autentikasi akun
              dan database PostgreSQL (termasuk Row Level Security). Proyek
              Production SIRANI berada di region <code>ap-southeast-1</code>.
            </li>
            <li>
              <strong className="text-ink">Cloudflare</strong> — hosting
              aplikasi (Cloudflare Pages) dan Pages Functions/API. Cloudflare
              dapat memproses log teknis operasional sesuai konfigurasi
              layanan.
            </li>
            <li>
              <strong className="text-ink">TokenHarbor</strong> — penyedia
              layanan AI eksternal yang hanya dipakai jika penjelasan AI
              diaktifkan. Saat ini AI dinonaktifkan di Production
              (<code>AI_EXPLANATION_ENABLED</code> tidak aktif).
            </li>
          </ul>
        </section>

        <section className="mt-10 space-y-3">
          <h2 className="text-xl font-semibold text-ink">
            5. Persetujuan pemrosesan data wajib
          </h2>
          <p className="text-sm leading-relaxed text-muted">
            Sebelum data kesehatan diproses, kamu perlu memberikan dua
            persetujuan wajib di halaman{' '}
            <Link to="/consent" className="font-semibold text-brand-700 underline">
              Persetujuan Privasi
            </Link>
            : (1) penggunaan layanan SIRANI, dan (2) pemrosesan data kesehatan
            (jawaban skrining, hasil, dan catatan TTD). Persetujuan dicatat di
            server bersama versi notis, waktu, dan kelompok usia. Tanpa
            persetujuan tersebut, pengiriman skrining ditolak.
          </p>
        </section>

        <section className="mt-10 space-y-3">
          <h2 className="text-xl font-semibold text-ink">
            6. Persetujuan penjelasan AI (opsional)
          </h2>
          <p className="text-sm leading-relaxed text-muted">
            Persetujuan AI bersifat terpisah dan opsional; kamu tetap dapat
            menggunakan SIRANI tanpa menyetujuinya. Persetujuan ini hanya
            diperlukan apabila fitur penjelasan AI diaktifkan pengelola, dan
            dapat ditarik kapan saja melalui halaman Persetujuan Privasi.
            Setelah ditarik, penjelasan hasil kembali dibuat secara
            deterministik.
          </p>
        </section>

        <section className="mt-10 space-y-3">
          <h2 className="text-xl font-semibold text-ink">
            7. Pemrosesan AI
          </h2>
          <p className="text-sm leading-relaxed text-muted">
            Penjelasan hasil skrining saat ini dibuat sepenuhnya oleh aturan
            deterministik server, tanpa AI generatif. AI <strong>tidak
            diaktifkan</strong> di Production. Jika nanti diaktifkan, hanya data
            minimum dari hasil Rule Engine yang dikirim ke TokenHarbor: kategori
            faktor yang ditemukan (kode dan label), bukti jawaban pemicu (nomor
            pertanyaan dan jawaban), edukasi, anjuran, dan catatan. Nama,
            email, ID pengguna, dan jawaban mentah di luar bukti pemicu tidak
            dikirim.
          </p>
          <p className="text-sm leading-relaxed text-muted">
            Lokasi pemrosesan penyedia, masa retensi di sisi penyedia, dan
            perjanjian pemrosesan data (DPA) belum tersedia atau belum diverifikasi.
            AI tidak boleh menentukan diagnosis, skor, kategori risiko, atau
            mengubah anjuran Rule Engine.
          </p>
        </section>

        <section className="mt-10 space-y-3">
          <h2 className="text-xl font-semibold text-ink">
            8. Hak pengguna atas data pribadi
          </h2>
          <ul className="list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-muted">
            <li>
              <strong className="text-ink">Akses:</strong> kamu dapat melihat
              data profil, status persetujuan, riwayat skrining, dan detail
              hasil milikmu melalui halaman aplikasi.
            </li>
            <li>
              <strong className="text-ink">Koreksi:</strong> kelompok usia dapat
              dilihat dan diperbarui di halaman Profil. Koreksi data lain dapat diajukan melalui kanal pengaduan resmi setelah informasi kontak tersedia di halaman ini.
            </li>
            <li>
              <strong className="text-ink">Penarikan persetujuan AI:</strong>{' '}
              tersedia melalui halaman Persetujuan Privasi (tombol
              mengaktifkan/mematikan penjelasan AI).
            </li>
            <li>
              <strong className="text-ink">Penarikan persetujuan wajib:</strong>{' '}
              mekanisme penarikan persetujuan layanan/data kesehatan dan
              akibatnya pada data yang sudah tersimpan juga belum ditetapkan pada versi notice ini.
            </li>
            <li>
              <strong className="text-ink">Penghapusan akun:</strong> ajukan
              dari halaman Profil dengan autentikasi ulang dan frasa konfirmasi
              <code> HAPUS AKUN</code>. Permintaan ditinjau oleh super admin;
              setelah disetujui, akun dihapus melalui layanan autentikasi dan
              data terkait (profil, kelompok usia, catatan persetujuan, sesi
              skrining, jawaban, hasil, penjelasan, jadwal/log TTD) ikut
              terhapus. Catatan audit dan permintaan penghapusan dipertahankan
              tanpa identitas pengguna.
            </li>
          </ul>
        </section>

        <section className="mt-10 space-y-3">
          <h2 className="text-xl font-semibold text-ink">
            9. Keamanan dan retensi data
          </h2>
          <p className="text-sm leading-relaxed text-muted">
            Akses data dibatasi dengan aturan keamanan tingkat baris (RLS) dan
            verifikasi kepemilikan/role di backend. Kunci layanan server
            (service role) dan kunci penyedia AI tidak pernah dikirim ke
            browser. Komunikasi dengan layanan pihak ketiga menggunakan HTTPS.
          </p>
          <p className="text-sm leading-relaxed text-muted">
            Masa retensi resmi per jenis data, jadwal penghapusan otomatis,
            dan masa simpan cadangan <strong>belum ditetapkan</strong>.
            Kondisi saat ini: data disimpan selama akun aktif dan dihapus
            mengikuti alur penghapusan akun; belum ada cron/penghapusan
            otomatis. Cadangan infrastruktur (jika tersedia) dapat menyimpan
            salinan untuk sementara setelah penghapusan; ketersediaan backup
            dan PITR belum terverifikasi.
          </p>
        </section>

        <section className="mt-10 space-y-3">
          <h2 className="text-xl font-semibold text-ink">
            10. Anak, orang tua/wali, dan sekolah
          </h2>
          <p className="text-sm leading-relaxed text-muted">
            SIRANI ditujukan untuk remaja putri, termasuk usia 12–15 tahun.
            Mekanisme persetujuan orang tua/wali dan dasar pemrosesan data
            pribadi anak <strong>belum diimplementasikan</strong>.
            Peran sekolah dan tenaga kesehatan dalam pendampingan, prosedur
            komunikasi, serta mekanisme pengaduan untuk pengguna anak juga
            belum ditetapkan pada versi notice ini.
          </p>
        </section>

        <section className="mt-10 space-y-3">
          <h2 className="text-xl font-semibold text-ink">
            11. Kontak pengelola dan pengaduan
          </h2>
          <p className="text-sm leading-relaxed text-muted">
            Kontak resmi pengelola data dan mekanisme pengaduan belum tersedia pada versi notice ini. Informasi akan dicantumkan di halaman ini saat tersedia.
          </p>
        </section>

        <section className="mt-10 space-y-3">
          <h2 className="text-xl font-semibold text-ink">
            12. Batasan hasil skrining
          </h2>
          <p className="text-sm leading-relaxed text-muted">
            Hasil SIRANI adalah skrining awal faktor yang perlu diperhatikan,
            bukan diagnosis medis. SIRANI tidak memberi skor, kategori risiko,
            atau kesimpulan anemia; tidak menggantikan pemeriksaan Hb dan
            penilaian tenaga kesehatan. Status anemia hanya dapat ditentukan
            melalui pemeriksaan Hb dan penilaian tenaga kesehatan.
          </p>
        </section>

        <p className="mt-10 border-t border-line pt-6 text-xs leading-relaxed text-muted">
          Privacy Notice v2 ({PRIVACY_NOTICE_VERSION}). Bukan klaim
          kepatuhan terhadap peraturan perlindungan data tertentu. Informasi yang belum tersedia akan diperbarui di halaman ini; pengguna akan diminta
          memberikan persetujuan terhadap versi notis yang berlaku.
        </p>
      </div>
    </Container>
  )
}
