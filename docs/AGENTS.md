# AGENTS.md — Instruksi Coding Agent SIRANI (V2)

## 1. Misi

Bangun SIRANI sesuai dokumen proyek. SIRANI adalah platform edukasi dan skrining awal
**faktor yang perlu diperhatikan** untuk remaja putri, **bukan** aplikasi diagnosis.

Sumber kebenaran kuesioner & aturan klinis:
- `Skrining Anemia.pdf` (satu-satunya acuan kuesioner 30 pertanyaan, 7 kelompok indikator,
  dan matriks 8 kategori).
- `docs/SCREENING_V2_CLINICAL_DECISIONS.md` (status pemetaan klinis supported/pending).
- `docs/SCREENING_V2_MIGRATION.md` (skema & migrasi V2).
- `docs/ENVIRONMENTS.md`, `docs/SECURITY.md`, `docs/AI_PRIVACY_GATE.md`.

Jika instruksi bertentangan, utamakan keselamatan data dan batasan klinis; hentikan dan
minta klarifikasi daripada mengarang aturan.

> Catatan historis: implementasi V1 (20 pertanyaan) sudah **dihapus** dari alur aktif.
> Dokumen historis V1 disimpan hanya sebagai arsip dan tidak boleh dijadikan standar.

## 2. Ketentuan Mutlak Kuesioner V2

- Kuesioner aktif: **tepat 30 pertanyaan** dari `Skrining Anemia.pdf`, sumber terpusat
  `src/features/screening/v2/questionnaire.ts`.
- Kelompok: 1–6 Pola makan & asupan gizi, 7–9 Konsumsi TTD, 10–12 Pengetahuan,
  13–18 Riwayat menstruasi, 19–21 Riwayat hidup/kebiasaan, 22–25 Riwayat penyakit,
  26–30 Gejala & tanda anemia.
- Jangan mengubah, menambah, mengurangi, memparafrasekan, mengurutkan ulang, atau
  mengubah opsi jawaban tanpa persetujuan eksplisit tenaga medis/pemilik instrumen.
- Semua 30 pertanyaan wajib dijawab. Opsi `Tidak ingin menjawab` hanya ada pada
  pertanyaan sensitif sesuai PDF (Q17, Q20, Q25). Pertahankan perbedaan `Tidak tahu`,
  `Tidak ingat`, `Tidak yakin`, `Belum menstruasi`, `Sulit menilai`.
- Q13 memakai input usia numerik (integer ≥ 0) atau `Belum menstruasi`; jangan membuat
  batas klinis buatan.
- Q10–Q12 (pengetahuan) dan Q20–Q21 (kebiasaan/riwayat) disimpan sebagai data; jangan
  membuat kategori/anjuran baru yang tidak ada di PDF.
- Jangan mengisi jawaban kosong dengan nilai default yang bermakna klinis. Jawaban
  kosong dan `Tidak ingin menjawab` **bukan** jawaban negatif.

## 3. Batasan Klinis

- Jangan menyebut hasil kuesioner sebagai diagnosis anemia; jangan menyatakan pengguna
  positif/negatif/bebas anemia.
- Jangan membuat skor, bobot, cutoff, kategori risiko, atau ambang Hb sendiri.
- Rule Engine hanya mengidentifikasi **8 kategori matriks PDF** (faktor yang perlu
  diperhatikan) beserta evidence, edukasi, dan anjuran dari matriks.
- Pemetaan jawaban → kategori hanya yang berstatus `supported` di
  `src/features/screening/v2/rule-engine.ts`. Pemetaan B (not supported) dan C
  (needs clarification) tetap `pending_clarification` dan **nonaktif**.
- Faktor hanya boleh muncul bila memiliki evidence; tanpa faktor → hasil netral
  (jangan menyimpulkan bebas anemia).
- Jadwal/dosis TTD harus berasal dari pedoman resmi dan persetujuan tenaga medis.
- Jangan membuat konten kesehatan baru tanpa sumber dan proses review.

## 4. Stack dan Arsitektur

- Frontend: React + Vite + TypeScript, Tailwind CSS.
- Hosting/API: Cloudflare Pages + Pages Functions.
- Auth/database: Supabase Auth + PostgreSQL (RLS).
- AI: TokenHarbor hanya dari backend (Pages Functions).
- Kontrak hasil aktif: `sirani-screening/2.0` (`src/features/screening/v2/result-contract.ts`).
- Endpoint submit aktif: `POST /api/screenings/v2` (RPC `submit_screening_v2`).
- Website Production: `https://sirani.my.id`; Supabase Production: `SIRANI-production`.

Jangan menambahkan VPS, Docker, microservices, Python backend, atau layanan berbayar
tanpa persetujuan pemilik proyek.

## 5. Security

- Secret hanya di environment server (tanpa prefix `VITE_`).
- Jangan pernah mengekspos TokenHarbor API key atau Supabase service-role key ke frontend.
- Terapkan RLS untuk semua data personal; endpoint memakai `requireUser` + cek kepemilikan.
- Verifikasi role admin di server (`requireAdmin`/`requireSuperAdmin`) untuk setiap
  endpoint admin; jangan percaya user_id/role dari body request.
- RPC sensitif hanya `service_role` (`REVOKE` dari public/anon/authenticated, `GRANT`
  ke `service_role`), `SECURITY DEFINER` dengan `search_path = ''`.
- Terapkan validasi input, rate limit, audit log, dan pagination.
- Jangan mengirim identitas pengguna/jawaban mentah yang tidak perlu ke LLM.
- Minimalkan logging data kesehatan; jangan log token/OTP/API key.
- Jangan mengubah kebijakan RLS untuk sekadar membuat fitur “berfungsi”.

## 6. AI Explanation V2

- Rule Engine V2 (`evaluateScreeningV2`) adalah sumber kebenaran; AI hanya menarasikan
  faktor, evidence, edukasi, dan anjuran yang diberikan (`buildAiV2Input`).
- Tolak diagnosis, certainty anemia/bebas anemia, faktor/kategori baru, perubahan
  evidence/anjuran, dosis/jadwal TTD, nilai Hb karangan, dan bahasa menakut-nakuti.
- Dua kill switch: `AI_EXPLANATION_ENABLED` (env, default OFF) **dan** privacy gate
  (`createPrivacyGate`) berbasis consent `ai_explanation` (fail-closed).
- Sediakan fallback deterministik (`v2-deterministic.ts`) dan jangan membuat alur
  skrining bergantung pada keberhasilan TokenHarbor.
- Jangan mengaktifkan AI tanpa consent `ai_explanation`, privacy notice APPROVED, dan
  konfigurasi TokenHarbor yang siap.

## 7. Kualitas Kode

- TypeScript strict; komponen dan service modular.
- Validasi skema di batas API (frontend & backend).
- Error handling eksplisit.
- Jangan menyimpan secret atau data produksi di repo.
- Tambahkan migration aditif untuk perubahan database; jangan destruktif tanpa alasan.
- Tambahkan test untuk setiap aturan dan endpoint sensitif.
- Jangan menghapus test agar pipeline lulus.
- Hindari duplikasi logic antara frontend dan backend; validasi server tetap wajib.

## 8. Workflow Implementasi

1. Audit struktur repo dan tulis rencana singkat.
2. Konfigurasi environment & foundation.
3. Schema/migrations dan RLS.
4. Auth dan consent flow.
5. Landing/dashboard.
6. Kuesioner 30 pertanyaan V2 persis sesuai `Skrining Anemia.pdf`.
7. Rule Engine V2 (8 kategori matriks) + evidence/edukasi/anjuran + unit tests.
8. Hasil, histori, dan detail V2.
9. AI Explanation V2 (TokenHarbor) dengan semantic validator, consent, dan fallback.
10. Edukasi dan manajemen konten.
11. Checklist TTD berdasarkan konfigurasi yang disetujui.
12. Admin V2, statistik agregat, audit.
13. Jalankan test, typecheck, build, `npm run check:db`.
14. Dokumentasikan deployment dan batas kuota.

Jangan mengklaim fitur selesai jika hanya UI mockup atau data dummy.

## 9. Environment Variables

Buat `.env.example`/`.dev.vars.example` hanya dengan placeholder. Variabel utama:
- Frontend: `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, `VITE_PUBLIC_SITE_URL`,
  `VITE_CSP_CONNECT_SRC`.
- Backend: `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `ENVIRONMENT`,
  `RATE_LIMIT_ENFORCEMENT`.
- AI (backend, default OFF): `AI_EXPLANATION_ENABLED`, `TOKENHARBOR_API_KEY`,
  `TOKENHARBOR_BASE_URL`, `TOKENHARBOR_PRIMARY_MODEL`, `TOKENHARBOR_SECONDARY_MODEL`,
  `TOKENHARBOR_PRIMARY_TIMEOUT_MS`, `TOKENHARBOR_SECONDARY_TIMEOUT_MS` (atau
  `TOKENHARBOR_MODEL`/`TOKENHARBOR_TIMEOUT_MS`).

Pastikan secret server tidak berawalan `VITE_`.

## 10. Laporan Kemajuan

Setelah setiap tahap, laporkan:
- file yang dibuat/diubah;
- fitur yang benar-benar berfungsi;
- migration yang dijalankan (dan yang belum diterapkan);
- test yang dijalankan dan hasilnya;
- risiko atau keputusan yang masih menunggu persetujuan;
- instruksi menjalankan secara lokal.

Jangan mengarang hasil test, deployment, atau persetujuan klinis.
