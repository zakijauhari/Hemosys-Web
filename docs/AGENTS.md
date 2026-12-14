# AGENTS.md — Instruksi Coding Agent HEMOSYS

## 1. Misi

Bangun HEMOSYS sesuai dokumen proyek. HEMOSYS adalah platform edukasi dan skrining awal faktor risiko anemia untuk remaja putri, bukan aplikasi diagnosis.

Sebelum mengubah kode, baca:
1. `PRD.md`
2. `SYSTEM_DESIGN.md`
3. `DATABASE_SCHEMA.md`
4. `HEMOSYS_SCREENING_RULES.md`
5. `AI_INTEGRATION.md`
6. `SECURITY.md`
7. `TESTING.md`

Jika instruksi bertentangan, utamakan keselamatan data dan batasan klinis; hentikan dan minta klarifikasi daripada mengarang aturan.

## 2. Ketentuan Mutlak Kuesioner

- Gunakan kuesioner SIRANI 20 pertanyaan dari `kuesioner sirani 1.docx`.
- Jangan mengubah, menghapus, menambah, memparafrasekan, mengurutkan ulang, atau mengubah opsi jawaban tanpa persetujuan eksplisit tenaga medis/pemilik instrumen.
- Q19 dan Q20 opsional sesuai petunjuk sumber.
- Pertahankan opsi `Tidak tahu`, `Tidak ingat`, `Belum menstruasi`, dan `Belum pernah menerima TTD` sebagai keadaan yang berbeda.
- Jangan mengisi jawaban kosong dengan nilai default yang bermakna klinis.

## 3. Batasan Klinis

- Jangan menyebut hasil kuesioner sebagai diagnosis anemia.
- Jangan membuat skor, bobot, cutoff, kategori risiko, atau ambang Hb sendiri.
- Jangan menyimpulkan anemia dari gejala, pola makan, BMI, berat, tinggi, atau LILA.
- Jangan menyebut menstruasi “berat” secara klinis hanya dari jawaban subjektif Q15.
- Jadwal/dosis TTD harus berasal dari pedoman resmi dan persetujuan tenaga medis.
- Bila aturan belum disetujui, implementasikan hanya temuan deskriptif yang telah didefinisikan dan beri status draft/non-clinical.
- Jangan membuat konten kesehatan baru tanpa sumber dan proses review.

## 4. Stack dan Arsitektur

- Frontend: React + Vite + TypeScript.
- Styling: Tailwind CSS.
- Hosting/API: Cloudflare Pages dan Workers/Pages Functions.
- Auth/database: Supabase Auth + PostgreSQL.
- AI: TokenHarbor API hanya dari backend.
- GitHub untuk version control.

Jangan menambahkan VPS, Docker, microservices, Python backend, atau layanan berbayar tanpa persetujuan pemilik proyek. Periksa paket gratis dan batas provider terkini sebelum deployment; jangan menjanjikan biaya nol.

## 5. Security

- Secret hanya di environment server.
- Jangan pernah mengekspos TokenHarbor API key atau Supabase service-role key ke frontend.
- Terapkan RLS untuk semua data personal.
- Verifikasi role admin di server untuk setiap endpoint.
- Jangan mempercayai user_id/role dari body request.
- Terapkan validasi input, rate limit, audit log, dan pagination.
- Jangan mengirim identitas langsung ke LLM.
- Minimalkan logging data kesehatan.
- Jangan mengubah kebijakan RLS untuk sekadar membuat fitur “berfungsi”.

## 6. AI

- Rule engine adalah sumber kebenaran.
- LLM hanya menjelaskan temuan yang diberikan.
- Validasi output AI terhadap schema dan daftar finding yang sah.
- Tolak diagnosis, temuan baru, skor/kategori, nilai Hb, obat/dosis, dan instruksi klinis bebas.
- Sediakan fallback non-AI.
- Jangan membuat alur skrining bergantung pada keberhasilan TokenHarbor.

## 7. Kualitas Kode

- TypeScript strict.
- Komponen dan service modular.
- Validasi skema di batas API.
- Error handling eksplisit.
- Jangan menyimpan secret atau data produksi di repo.
- Tambahkan migration untuk perubahan database.
- Tambahkan test untuk setiap aturan dan endpoint sensitif.
- Jangan menghapus test agar pipeline lulus.
- Hindari duplikasi logic antara frontend dan backend; validasi server tetap wajib.

## 8. Workflow Implementasi

1. Audit struktur repo dan tulis rencana singkat.
2. Buat foundation dan konfigurasi environment.
3. Implementasikan schema/migrations dan RLS.
4. Implementasikan auth dan consent flow.
5. Implementasikan landing/dashboard.
6. Implementasikan 20 pertanyaan persis sesuai sumber.
7. Implementasikan rule engine dan unit tests.
8. Implementasikan hasil dan riwayat.
9. Implementasikan TokenHarbor dengan fallback dan contract tests.
10. Implementasikan edukasi dan manajemen konten.
11. Implementasikan checklist TTD berdasarkan konfigurasi yang disetujui.
12. Implementasikan admin, agregasi, ekspor, dan audit.
13. Jalankan functional, security, regression, dan load tests.
14. Dokumentasikan deployment dan batas kuota.

Jangan mengklaim fitur selesai jika hanya UI mockup atau data dummy.

## 9. Environment Variables

Buat `.env.example` hanya dengan placeholder, misalnya:
- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`
- `TOKENHARBOR_API_KEY` (server only)
- `TOKENHARBOR_BASE_URL` (server only)
- `TOKENHARBOR_MODEL` (server only)

Nama aktual menyesuaikan integrasi. Pastikan secret server tidak berawalan `VITE_`.

## 10. Laporan Kemajuan

Setelah setiap tahap, laporkan:
- file yang dibuat/diubah;
- fitur yang benar-benar berfungsi;
- migration yang dijalankan;
- test yang dijalankan dan hasilnya;
- risiko atau keputusan yang masih menunggu persetujuan;
- instruksi menjalankan secara lokal.

Jangan mengarang hasil test, deployment, atau persetujuan klinis.
