# HEMOSYS — System Design

**Versi:** 1.0-draft

## 1. Arsitektur Tingkat Tinggi

```text
Browser (React + Vite + TypeScript)
        |
        | HTTPS
        v
Cloudflare Pages / Workers API
        |                         \
        |                          \ TokenHarbor API
        v                           \ (server-to-server only)
Supabase Auth + PostgreSQL           LLM explanation
        |
        +-- profiles
        +-- screening_sessions / answers / results
        +-- TTD schedules / logs
        +-- education content (Stage 4.6: statis di build, bukan tabel)
        +-- admin audit logs
```

Frontend tidak menyimpan secret TokenHarbor atau Supabase service-role key. Semua operasi sensitif dilakukan melalui API server-side dan/atau kebijakan Supabase RLS yang benar.

## 2. Komponen

### Frontend
- Landing page dan halaman edukasi publik.
- Auth dan consent flow.
- Dashboard pengguna.
- Wizard kuesioner 20 pertanyaan.
- Halaman hasil dan riwayat.
- Checklist TTD.
- Dashboard admin.

### Struktur frontend aktual (Stage 4.1–4.6)
- `src/app/` — router, konfigurasi navigasi, dan shell aplikasi.
- `src/components/layout/` — header/footer publik, header aplikasi, skip link, dan scroll restoration.
- `src/components/ui/` — komponen presentasional kecil (tombol, kartu, badge, form field, ikon).
- `src/features/auth/` — Supabase Auth service, provider, session state, guard, validasi, dan error mapping.
- `src/features/screening/` — kontrak data terpusat (katalog pertanyaan + validasi + mapping baris DB), API client, model jawaban, dan ringkasan jawaban.
- `src/features/account/` — API client akun (age band + permintaan penghapusan akun) yang memanggil endpoint `/api/account/*` dengan token sesi.
- `src/features/education/` — konten edukasi statis bertipe (lima artikel, empat kategori, delapan sumber), helper waktu baca/pencarian, ilustrasi SVG orisinal, dan renderer blok aman.
- `src/pages/` — halaman untuk setiap route.
- `src/hooks/`, `src/lib/`, `src/styles/` — hook, util, dan design token.

Route publik: `/`, `/education`, `/education/:slug`, dan halaman 404. `/login` dan `/register` adalah public-only (pengguna authenticated dialihkan ke dashboard). Route aplikasi protected: `/dashboard`, `/profile`, `/screening`, `/screening/history`, `/screening/history/:id`. Pengguna authenticated yang membuka halaman edukasi tetap memakai shell publik (header/footer publik), dengan tautan Dashboard di header.

Stage 4.2 mengimplementasikan registrasi, login, logout, session restoration, auth listener, validasi form, error aman, loading guard, serta redirect internal terbatas. Route guard adalah kontrol UX, bukan otorisasi data; RLS dan backend tetap menjadi batas keamanan. Mock Supabase lokal menyediakan subset GoTrue untuk pengujian, bukan Auth produksi. Consent/age-band, hasil, TTD, dan admin belum diimplementasikan pada tahap ini.

Stage 4.3 mengimplementasikan wizard kuesioner 20 pertanyaan sebagai alur lokal terproteksi di `/screening`: enam langkah (bagian A–E ditambah tinjauan), progres yang berubah per langkah, validasi format di klien, Q1–Q18 wajib dan Q19–Q20 opsional (boleh diisi sebagian), navigasi yang tidak melewati bagian yang belum lengkap, fokus otomatis ke pertanyaan yang belum dijawab, dan halaman tinjauan dengan tombol Ubah. Jawaban hanya hidup dalam state komponen selama sesi; tidak ada penyimpanan browser (localStorage/sessionStorage) dan belum ada skoring/interpretasi.

Stage 4.4 mengintegrasikan kuesioner dengan backend dan database tanpa Supabase Cloud:
- Kontrak satu sumber (`src/features/screening/questionnaire.ts`) dipakai frontend dan Cloudflare Functions (validasi, kode jawaban, mapping ke baris `screening_answers`) sehingga tidak ada dua definisi validasi.
- `POST /api/screenings` memverifikasi `requireUser`, memvalidasi seluruh payload di server (Q1–Q18 wajib, Q19–Q20 opsional/parsial, key tidak dikenal ditolak, `user_id` dari klien ditolak), lalu memanggil RPC `private.submit_screening` (migrasi `0006`) untuk menyimpan sesi `submitted` + jawaban secara atomik dan idempoten per `client_request_id`.
- `GET /api/screenings` (pagination, hanya milik sendiri) dan `GET /api/screenings/:id` (detail milik sendiri; selain itu `404`).
- Frontend menambah loading, cegah double-submit, pertahankan jawaban saat request gagal, pesan sukses hanya setelah respons sukses, serta halaman `/screening/history` dan `/screening/history/:id` untuk riwayat dan detail jawaban tanpa interpretasi.

Stage 4.5 menyelaraskan pengalaman pengguna (dashboard, profil, skrining, riwayat, detail, dan autentikasi) tanpa mengubah arsitektur:

- Dashboard menampilkan nama tampilan pengguna dan mengambil ringkasan skrining sungguhan dari `GET /api/screenings` (jumlah total + sesi terakhir) dengan state loading/error/empty; tidak ada statistik atau ringkasan kesehatan yang dibuat-buat.
- Profil mengintegrasikan akun dengan backend: data akun dari sesi, editor kelompok usia (`GET/PUT /api/account/age-band`), dan panel status penghapusan akun (`GET/POST/DELETE /api/account/deletion-request`). Kelompok usia adalah deklarasi mandiri (tanpa tanggal/tahun lahir, tidak diisi dari jawaban kuesioner, tidak memblokir akun) dan hanya diperbarui setelah respons backend sukses.
- Alur penghapusan akun di profil: tampilkan status terakhir (pending/approved/rejected/cancelled/completed/failed), ajukan dengan frasa konfirmasi `HAPUS AKUN`, dan batalkan bila masih pending. Tidak ada persetujuan mandiri, tidak ada penghapusan dari browser, dan detail internal workflow tidak ditampilkan; batas reautentikasi backend (`403`) disampaikan apa adanya.
- Safe redirect memuat tujuan internal yang diizinkan: `/dashboard`, `/profile`, `/education`, `/screening`, `/screening/history`, dan `/screening/history/:id` (UUID). `/education` kini publik, tetapi tetap diizinkan sebagai tujuan redirect internal yang aman. URL eksternal/protocol-relative/kredensial tetap ditolak.
- Navigasi aplikasi memuat lima tujuan konsisten di desktop dan seluler: Dashboard, Skrining, Riwayat Skrining, Edukasi, Profil — dengan state aktif yang benar (Skrining hanya di `/screening`; Riwayat Skrining juga di detail; Edukasi juga di detail artikel).

Stage 4.6 mempublikasikan pusat edukasi statis:

- `/education` dan `/education/:slug` berada di `PublicLayout`, sehingga dapat dibaca tanpa login. Pengguna authenticated tetap melihat tautan Dashboard; tautan skrining tetap tersedia di pusat edukasi dan di akhir setiap artikel.
- Konten berada di `src/features/education/content.ts` sebagai data TypeScript bertipe: lima artikel, empat kategori, dan delapan sumber resmi (WHO, Kemenkes RI, UNICEF) dengan tanggal publikasi/akses. Tidak ada CMS, dashboard admin konten, CRUD, endpoint API, migration, atau tabel database baru.
- Pusat edukasi menyediakan artikel unggulan, filter kategori dengan state aktif, kartu artikel, waktu baca yang dihitung dari isi, sumber per artikel, dan artikel terkait. Detail artikel merender blok teks/list/callout/FAQ sebagai komponen React tanpa `dangerouslySetInnerHTML`.
- Ilustrasi dibuat sebagai SVG orisinal di `src/features/education/illustrations.tsx`; tidak ada aset eksternal atau hotlinking. Semua halaman memakai design token dan komponen UI yang sudah ada.
- Konten menjelaskan anemia, zat besi, gizi seimbang, menstruasi, dan TTD secara edukatif tanpa diagnosis, ambang Hb, dosis pribadi, atau klaim pengobatan. Batas ini dinyatakan di pusat edukasi dan di setiap artikel.

Stage 4.7 mengoptimalkan performa dan kualitas antarmuka tanpa mengubah logika bisnis, kontrak API, auth, atau skema database:

- Pemuatan halaman per rute memakai `React.lazy` + `Suspense` dengan fallback `PageLoading` (`role="status"`, `aria-live`, menghormati `prefers-reduced-motion`) di `PublicLayout` dan `AppLayout`. Hanya Landing dan NotFound yang tetap eager; Dashboard, Login, Register, Skrining, Riwayat, Detail, Profil, dan Edukasi dipecah per rute sehingga route pertama hanya mengunduh entry + CSS.
- Ukuran entry turun dari 600.50 kB (168.99 kB gzip) menjadi 497.09 kB (143.80 kB gzip); peringatan Vite >500 kB hilang. Tidak ada perubahan dependensi. `illustrations` tetap satu chunk bersama karena hanya dimuat pada rute edukasi (30.27 kB / 9.30 kB gzip); pemecahan lebih jauh dinilai tidak sepadan.
- Fokus keyboard diperbaiki: menu seluler mengembalikan fokus ke tombol pemicu saat `Escape`, dan validasi Login/Registrasi memfokuskan isian pertama yang salah. `useDocumentTitle` kini juga memperbarui `description`, `og:title`, dan `og:description` untuk halaman publik dan mengembalikannya saat unmount; `index.html` menambah default `og:*`.

Stage 5.1A.1 menyiapkan kompatibilitas Supabase Cloud tanpa menghubungkan remote:
- `private.submit_screening` tetap menjadi implementasi atomik/idempoten. Migrasi `0007` menambah `public.submit_screening` sebagai wrapper `SECURITY DEFINER` dengan `search_path = ''`, revoke dari PUBLIC, dan EXECUTE hanya untuk `service_role`.
- Backend tetap memanggil `client.rpc('submit_screening', ...)` memakai service-role client server-side; `p_user_id` selalu berasal dari hasil verifikasi `auth.getUser(token)`, bukan body request.
- Schema `private` tetap tidak diekspos PostgREST (`config.toml` default: `public`, `graphql_public`).

### Backend API
- Validasi request dan session.
- Otorisasi role.
- Persistensi data.
- Pemanggilan mesin aturan TypeScript.
- Pemanggilan TokenHarbor untuk penjelasan.
- Ekspor data admin.
- Audit log.
- Rate limiting dan penanganan error.

### Rule engine
- Fungsi murni/deterministik.
- Tidak memanggil LLM.
- Menghasilkan struktur temuan dan metadata.
- Menyimpan versi aturan yang digunakan.

### AI explanation service
- Menerima hanya data temuan yang diperlukan.
- Tidak menerima nama, email, alamat, atau identitas langsung.
- Menghasilkan penjelasan dengan format terstruktur.
- Output divalidasi sebelum disimpan/ditampilkan.
- Tidak berwenang mengubah hasil rule engine.

## 3. Alur Pengguna

1. Pengunjung membuka landing page.
2. Pengguna membaca penjelasan dan pemberitahuan privasi.
3. Pengguna mendaftar dan menyelesaikan alur persetujuan yang ditetapkan.
4. Pengguna masuk ke dashboard.
5. Pengguna memulai kuesioner.
6. Frontend memvalidasi format input; backend memvalidasi ulang.
7. Backend menyimpan sesi dan jawaban.
8. Rule engine menghitung temuan deterministik.
9. Backend menyimpan hasil beserta `ruleset_version`.
10. Backend dapat meminta LLM membuat penjelasan dari temuan terstruktur.
11. Output AI divalidasi; jika gagal, gunakan teks fallback yang disetujui.
12. Pengguna melihat hasil dan edukasi terkait.

## 4. Alur Admin

1. Admin login dengan akun yang memiliki role terotorisasi.
2. Backend memverifikasi role dan izin untuk setiap endpoint.
3. Dashboard mengambil data agregat dengan pagination/range tanggal.
4. Detail responden hanya dapat diakses sesuai izin.
5. Ekspor membutuhkan izin khusus, filter eksplisit, dan audit log.
6. Data agregat menggunakan perlindungan terhadap kelompok kecil.

## 5. Struktur Kode yang Disarankan

```text
src/
  app/
  components/
  pages/
    public/
    auth/
    user/
    admin/
  features/
    screening/
    ttd/
    education/
    profile/
  lib/
    supabase/
    api/
    validation/

functions/
  api/
    screening/
    ttd/
    admin/
    ai/

server/
  screening/
    engine.ts
    validators.ts
    result_generator.ts
    rules/
      respondent_rules.ts
      symptom_rules.ts
      dietary_rules.ts
      menstrual_ttd_rules.ts
      hb_rules.ts
  ai/
    tokenharbor.ts
    prompts.ts
    output_schema.ts
  security/
    authorization.ts
    rate_limit.ts
    audit.ts
```

Sesuaikan struktur aktual dengan konvensi Cloudflare/Vite yang dipilih; jangan membuat dua implementasi mesin aturan yang berbeda.

## 6. Prinsip API

Contoh endpoint konseptual:
- `POST /api/screenings` — membuat sesi dan menyimpan jawaban.
- `GET /api/screenings` — daftar riwayat milik pengguna.
- `GET /api/screenings/:id` — detail sesi milik pengguna.
- `POST /api/screenings/:id/explanation` — meminta penjelasan AI bila belum tersedia.
- `GET /api/ttd` — jadwal/log milik pengguna.
- `POST /api/ttd/logs` — mencatat checklist.
- `GET /api/admin/overview` — statistik admin.
- `GET /api/admin/respondents` — daftar responden dengan pagination.
- `GET /api/admin/screenings/:id` — detail jika berwenang.
- `POST /api/admin/exports` — ekspor tercatat.

Endpoint final wajib menggunakan autentikasi, validasi skema, otorisasi, dan rate limiting sesuai risiko.

## 7. Keandalan dan Kegagalan

- Database gagal: tampilkan pesan aman, jangan mengklaim data tersimpan.
- AI timeout/429/5xx: tampilkan hasil aturan dan fallback.
- AI output tidak valid: buang output AI, jangan mengubah hasil aturan.
- Duplikasi submit: gunakan idempotency key atau strategi deduplikasi.
- Jaringan terputus: jangan menampilkan status sukses sebelum server mengonfirmasi.
- Simpan timestamp server dan zona waktu secara konsisten (UTC di database, lokal di UI).

## 8. Kinerja

- Query dengan indeks yang sesuai.
- Pagination untuk tabel admin dan riwayat.
- Hindari pemanggilan LLM berulang untuk hasil yang sama.
- Simpan penjelasan AI setelah validasi; cache berdasarkan hasil dan versi prompt.
- Terapkan rate limit per akun/IP sesuai kebijakan.
- Uji 40 pengguna aktif bersamaan dengan campuran aktivitas: login, membuka edukasi, submit kuesioner, membaca hasil, mencatat TTD.

## 9. Deployment

- GitHub sebagai repositori.
- Environment terpisah untuk development dan production.
- Cloudflare Pages/Workers untuk frontend dan API.
- Supabase project untuk database/auth.
- TokenHarbor secret hanya pada environment server.
- Migrasi database terkontrol.
- Verifikasi paket gratis dan batas layanan sebelum rilis.
- Domain gratis subdomain provider dapat digunakan untuk tahap awal; domain kustom opsional.

## 10. Rencana Integrasi Rule Engine (Stage 6.4.1 — desain, belum diterapkan)

Status: desain arsitektur. Rule engine Stage 6.3.3
(`src/features/screening/rule-engine.ts`) sudah ada dan lulus unit test, tetapi
belum dipanggil backend, belum disimpan, dan belum ditampilkan. Tidak ada kode,
migration, endpoint, atau RLS yang diubah pada Stage 6.4.1.

### 10.1 Alur target

1. Responden terautentikasi mengisi kuesioner di `/screening` (state lokal).
2. Frontend mengirim **hanya** jawaban asli melalui `POST /api/screenings`.
3. Backend `requireUser` memverifikasi token; `user_id` diambil dari token, bukan
   body. `client_request_id` divalidasi UUID.
4. Backend menjalankan `validateSubmission` (kontrak yang sama dengan frontend).
5. Backend mengubah submission menjadi bentuk `QuestionnaireAnswers` internal
   (adapter dari baris jawaban) lalu memanggil `evaluateScreening` **server-side**.
6. Backend memvalidasi ulang hasil terhadap kontrak Stage 6.3.3 (runtime guard),
   lalu memanggil satu RPC atomik yang menyimpan sesi + jawaban + hasil.
7. Backend mengembalikan respons aman: sesi + `result` exact contract (atau
   `null` untuk sesi lama).
8. Frontend menampilkan ringkasan/finding/follow-up dari `result`, bukan
   menghitung sendiri.
9. Riwayat/detail membaca hasil yang sama dari `GET /api/screenings` dan
   `GET /api/screenings/:id`.

Hasil dari frontend tidak pernah diterima, tidak dipakai, dan tidak disimpan.
`POST /api/screenings` harus menolak/mengabaikan field `result`/`screening_result`
dari klien.

### 10.2 Kontrak persistensi

Kontrak hasil mengikuti discriminated union Stage 6.3.3:
`InScopeScreeningResult` dan `OutOfScopeScreeningResult` (scope_status,
data_status, screening_summary, hb_assessment, pregnancy_status, findings,
consistency_warnings, follow_up). Tidak ada diagnosis, skor, kategori tunggal,
emergency, atau dosis.

`screening_results` aktual (migrasi 0001) belum cukup:

- `findings jsonb` array, `hb_assessment jsonb` object, `follow_up jsonb` array,
  sedangkan kontrak memakai `findings` daftar kode, `hb_assessment` string enum,
  dan `follow_up` string enum.
- Belum ada `scope_status`, `data_status`, `screening_summary`,
  `pregnancy_status`, `consistency_warnings`.
- Hanya ada `engine_version`; `ruleset_version` ada di `screening_sessions`.

Usulan additive (belum dibuat): tambah `result jsonb not null` (object) dan
`contract_version text` pada `screening_results`, pertahankan kolom legacy untuk
kompatibilitas, dan isi `screening_sessions.ruleset_version` dengan versi ruleset
final (bukan `0.0-pending`). `result` menyimpan exact contract; `engine_version` +
`contract_version` + `ruleset_version` menjaga hasil historis tetap dapat dibaca
setelah engine berubah. Lihat `docs/DATABASE_SCHEMA.md` §6.

### 10.3 Atomicity dan idempotensi

- Buat RPC baru (mis. `public.submit_screening_with_result` /
  `private.submit_screening_with_result`) `security definer`, grant EXECUTE hanya
  `service_role`. Body menyimpan sesi `submitted`, jawaban, dan
  `screening_results.result` dalam **satu transaksi**.
- Pertahankan unique `(user_id, client_request_id)` dan unique
  `screening_results.session_id`. Pengiriman ulang dengan `client_request_id`
  sama mengembalikan sesi yang sama, tidak membuat jawaban/hasil duplikat, dan
  tidak menimpa hasil lama (first-write-wins).
- Rule engine dieksekusi sebelum RPC. Jika engine gagal/validasi gagal, RPC
  tidak dipanggil sehingga tidak ada sesi parsial.
- Sesi lama (Stage 4.4) tidak punya hasil. `result` dibiarkan `null`; tidak ada
  backfill otomatis. UI harus menampilkan fallback "hasil tidak tersedia untuk
  sesi lama".
- RPC lama tetap ada untuk kompatibilitas; endpoint memakai RPC baru.

### 10.4 API response contract

- `POST /api/screenings` → `{ session, result, duplicate? }`, `result` exact
  contract atau `null`.
- `GET /api/screenings/:id` → `{ session, answers, result }`, `result` atau
  `null`.
- `GET /api/screenings` (list) tetap ringan; tambahkan minimal `has_result`.
  Bila produk ingin badge ringkasan di riwayat, tambahkan field kompak (mis.
  `screening_summary`, `scope_status`) sebagai keputusan terpisah.
- `GET /api/admin/screenings/:id` membaca `result` penuh dan tetap melalui
  `withAdminAudit`.

### 10.5 Batas AI

TokenHarbor tidak dihubungkan pada tahap ini. Nanti AI hanya boleh menerima
`result` tersanitasi yang sudah dipersistenkan: `scope_status`, `data_status`,
`screening_summary`, `hb_assessment`, `pregnancy_status`, `findings`,
`consistency_warnings`, `follow_up`. AI tidak boleh menghitung ulang Hb,
mengubah/menambah/menghapus finding, mengubah scope/follow-up, mendiagnosis,
menyimpulkan kehamilan, atau mengarang saran medis. Endpoint AI tetap belum
dibuat.

### 10.6 Keamanan

- Otorisasi baris: POST memakai `user_id` dari token; GET/detail memeriksa
  kepemilikan (404 tanpa membocorkan keberadaan); riwayat difilter `user_id`.
- Admin hanya lewat backend service role yang memverifikasi role dan menulis
  audit sebelum operasi; tidak ada policy RLS admin baru.
- `screening_results` tetap RLS owner-select; `service_role` tetap tanpa grant
  INSERT/UPDATE langsung (tulis hanya lewat RPC security definer).
- Jangan mencatat jawaban, Hb, atau `result` ke log/audit metadata. Error API
  tetap generik.
- Hasil historis tetap dapat dibaca pemilik setelah engine berubah karena
  `result` + versi tersimpan.

### 10.7 File yang diperkirakan berubah pada tahap implementasi

- `src/features/screening/questionnaire.ts` — konstanta versi engine/ruleset dan
  adapter submission → `QuestionnaireAnswers` (atau reuse `answersFromRows`).
- `src/features/screening/rule-engine.ts` — ekspor versi + runtime guard hasil.
- `src/features/screening/api.ts` — tipe `result`, `has_result`.
- `src/pages/ScreeningPage.tsx`, `ScreeningDetailPage.tsx`,
  `ScreeningHistoryPage.tsx` — render hasil dan fallback sesi lama.
- komponen hasil baru di `src/features/screening/` (mis. `ResultSummary.tsx`).
- `functions/api/screenings/index.ts`, `functions/api/screenings/[id].ts`,
  `functions/api/admin/screenings/[id].ts`.
- migration baru `supabase/migrations/20261214090009_*.sql` + `supabase/tests/rls_checks.sql`.
- `scripts/mock-supabase.mjs`, `scripts/runtime-check.mjs`.
- test: `tests/unit/screening-*.test.ts(x)`.

### 10.8 Urutan implementasi yang disarankan

1. Versi engine/ruleset + adapter + runtime guard + unit test murni (tanpa DB).
2. Migration additive + RPC atomik baru + grant + skenario RLS PGlite.
3. Integrasi backend POST (hitung + simpan + respons), duplicate path, detail,
   list, admin.
4. Integrasi frontend completion/detail/riwayat + wording non-diagnostik.
5. Runtime test (mock Supabase) + regression penuh + docs final.

### 10.9 Blocker dan keputusan terbuka

- Skema `screening_results` harus dimigrasikan; tanpa itu kontrak tidak dapat
  disimpan utuh.
- Nama/format versi engine dan ruleset belum ditetapkan dan harus menggantikan
  `RULESET_VERSION_PENDING`.
- Kebijakan sesi lama tanpa hasil: tampilkan sebagai legacy atau backfill
  (butuh keputusan produk/klinis).
- Bentuk respons list (ringan vs membawa `result`) belum diputuskan.
- Perilaku retry bila engine berubah antar-pengiriman ulang: first-write-wins
  diusulkan, perlu konfirmasi.
- Integrasi ini tetap `PENDING_CLINICAL_REVIEW`; tidak ada klaim validasi klinis.
