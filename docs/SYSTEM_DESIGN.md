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

## 10. Integrasi Rule Engine (6.4.2 kontrak; 6.4.4 DB; 6.4.5 backend; 6.4.6 frontend)

Status: kontrak dibekukan Stage 6.4.2; kolom hasil + RPC atomik 0009 diterapkan
Stage 6.4.4; backend API (POST/list/detail/admin) Stage 6.4.5; presentasi hasil
di frontend Stage 6.4.6. TokenHarbor tetap tidak terhubung.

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

Keputusan final Stage 6.4.2, diterapkan di migrasi 0009: tambah `result jsonb NULL`,
`contract_version text NULL`, dan `ruleset_version text NULL` pada
`screening_results`, pertahankan kolom legacy untuk kompatibilitas, dan isi
`screening_sessions.ruleset_version` dengan versi ruleset final (bukan
`0.0-pending`). `result` menyimpan exact contract; `engine_version` +
`ruleset_version` + `contract_version` menjaga hasil historis tetap dapat dibaca
setelah engine berubah. Kolom baru **nullable** agar sesi lama tanpa hasil tetap
valid; RPC baru yang mewajibkan nilai non-null untuk setiap hasil baru. Lihat
`docs/DATABASE_SCHEMA.md` §6 dan §10.10 di bawah.

### 10.3 Atomicity dan idempotensi

- RPC `public.submit_screening_with_result` /
  `private.submit_screening_with_result` (`security definer`) **diterapkan pada
  migrasi 0009**, grant EXECUTE hanya `service_role`. Body menyimpan sesi
  `submitted`, jawaban (`p_answers.rows`), dan `screening_results`
  (engine_version, ruleset_version, contract_version, result) dalam **satu
  transaksi**. RPC lama tetap ada dan tidak diubah.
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

- `POST /api/screenings` → `{ session, result, result_status, duplicate? }`,
  `result` exact contract atau `null`; `result_status` =
  `available | not_recorded | unavailable`.
- `GET /api/screenings/:id` → `{ session, answers, result, result_status }`.
- `GET /api/screenings` (list) tetap ringan; setiap item menambah
  `has_result: boolean` yang bernilai `true` hanya bila baris hasil ada, `result`
  non-null, dan `contract_version` saat ini didukung. Field kompak tambahan
  tidak diikutsertakan pada tahap ini.
- `GET /api/admin/screenings/:id` membaca `result` penuh dan tetap melalui
  `withAdminAudit`; `result_status` juga dikembalikan. Kolom legacy tidak
  ditampilkan sebagai hasil klinis.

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

- `src/features/screening/version.ts` (baru) — `ENGINE_VERSION`,
  `RULESET_VERSION`, `RESULT_CONTRACT_VERSION`.
- `src/features/screening/result-contract.ts` (baru) — runtime validator hasil +
  status baca (`available`/`not_recorded`/`unavailable`).
- `src/features/screening/questionnaire.ts` — adapter submission →
  `QuestionnaireAnswers` (atau reuse `answersFromRows`).
- `src/features/screening/api.ts` — tipe `result`, `result_status`, `has_result`.
- `src/pages/ScreeningPage.tsx`, `ScreeningDetailPage.tsx`,
  `ScreeningHistoryPage.tsx` — render hasil dan fallback sesi lama.
- komponen hasil baru di `src/features/screening/` (mis. `ResultSummary.tsx`).
- `functions/api/screenings/index.ts`, `functions/api/screenings/[id].ts`,
  `functions/api/admin/screenings/[id].ts`.
- migration baru `supabase/migrations/20261214090009_*.sql` + `supabase/tests/rls_checks.sql`.
- `scripts/mock-supabase.mjs`, `scripts/runtime-check.mjs`.
- test: `tests/unit/screening-*.test.ts(x)`.

### 10.8 Urutan implementasi yang disarankan

1. `version.ts` + adapter submission + runtime guard hasil + unit test murni
   (tanpa DB).
2. Migration additive + RPC atomik baru + grant + skenario RLS PGlite.
3. Integrasi backend POST (hitung + simpan + respons), duplicate path, detail,
   list, admin.
4. Integrasi frontend completion/detail/riwayat + wording non-diagnostik.
5. Runtime test (mock Supabase) + regression penuh + docs final.

Status Stage 6.4.5: langkah 1–3 dan runtime test backend selesai; langkah 4
(frontend) belum. Verifikasi Supabase nyata juga belum.

### 10.9 Keputusan yang dibekukan

- Migrasi additive; `result`/`contract_version`/`ruleset_version` nullable untuk
  baris lama, wajib non-null untuk hasil baru (dijaga RPC).
- Versi: `hemosys-engine/1.0.0`, `hemosys-ruleset/1.0.0`,
  `hemosys-result/1.0`.
- Sesi lama tanpa hasil: `result:null`, `result_status=not_recorded`; tanpa
  backfill.
- List riwayat: `has_result` cukup; tidak membawa hasil penuh.
- Retry: first-write-wins; hasil dan versi asli dipertahankan.
- Lapisan database (kolom + RPC 0009) diterapkan pada Stage 6.4.4; API/frontend
  belum.
- Integrasi ini tetap `PENDING_CLINICAL_REVIEW`; tidak ada klaim validasi klinis.

### 10.10 Kontrak final Stage 6.4.2

**Versi (dibekukan)**

| Konstanta | Nilai | Cakupan | Naik bila |
|---|---|---|---|
| `QUESTIONNAIRE_VERSION` | `1.1` | Instrumen SIRANI | redaksi/opsi/urutan berubah |
| `ENGINE_VERSION` | `hemosys-engine/1.0.0` | Implementasi evaluator deterministik | patch: refactor tanpa perubahan output; minor: aturan/keluaran baru; major: perubahan kontrak evaluator |
| `RULESET_VERSION` | `hemosys-ruleset/1.0.0` | Kondisi + ambang aturan | patch: wording/dokumentasi; minor: aturan baru tanpa mengubah hasil lama; major: ambang/kondisi/finding berubah |
| `RESULT_CONTRACT_VERSION` | `hemosys-result/1.0` | Struktur hasil terserialisasi | minor: field opsional/enum baru; major: field/enum dihapus, diganti, atau berubah makna |

`RULESET_VERSION_PENDING = '0.0-pending'` hanya untuk data historis; tidak
dipakai untuk submit baru. Versi historis tidak ditulis ulang.

**Struktur JSONB** — `screening_results.result` menyimpan exact
`ScreeningResult` tanpa metadata versi di dalam JSON. Contoh:

```json
{
  "scope_status": "in_scope",
  "data_status": "ready",
  "screening_summary": "findings_reported",
  "hb_assessment": "below_reference_mild",
  "pregnancy_status": "not_assessed",
  "findings": ["reported_frequent_fatigue"],
  "consistency_warnings": [],
  "follow_up": "discuss_with_health_worker"
}
```

Semua 8 field wajib ada. `out_of_scope` memakai
`data_status=not_assessed`, `screening_summary=not_applicable`,
`hb_assessment=not_assessed`, `follow_up=not_applicable`, findings/warnings
kosong. Runtime validator bawaan `hemosys-result/1.0` memvalidasi enum dan
kombinasi scope; versi lama/tidak dikenal → `result_status=unavailable` dan
`result:null`. Future minor contract: pembaca boleh mengabaikan field tambahan
yang tidak dikenal selama semua field wajib `1.0` valid; major berbeda =
`unavailable`.

**RPC (`submit_screening_with_result`)** — diterapkan di migrasi 0009.

Argumen:
`p_user_id uuid, p_questionnaire_version text, p_ruleset_version text,
p_client_request_id uuid, p_answers jsonb, p_engine_version text,
p_contract_version text, p_result jsonb` → `uuid` (session id).

Semantics:

- Validasi argumen wajib non-null; `p_answers` wajib object dengan `rows` array
  berisi object baris jawaban; `p_result` object; `p_contract_version` wajib
  persis `hemosys-result/1.0`; struktur/enum/kode finding-warning dan kombinasi
  scope divalidasi di database. RPC menolak payload/versi tidak valid sebelum
  menulis apa pun.
- Insert sesi `submitted` `on conflict (user_id, client_request_id) do nothing`;
  bila baris baru, insert jawaban + `screening_results`
  (`engine_version`, `ruleset_version`, `contract_version`, `result`).
- Bila konflik (retry): tidak menulis jawaban/hasil baru; mengembalikan session
  id yang ada. Hasil + versi pertama dipertahankan meski engine berubah.
- Jika sesi lama tanpa hasil: retry tidak membuat hasil (tanpa backfill).
- Transactional: kegagalan insert hasil membatalkan sesi + jawaban.
- EXECUTE wrapper hanya `service_role`; `anon`/`authenticated` ditolak; fungsi
  `private.*` baru tidak di-grant langsung; RPC lama tetap ada dan tidak
  berubah; `service_role` tetap tanpa INSERT/UPDATE langsung ke
  `screening_results`.

**Error matrix**

| Kondisi | HTTP/efek | Catatan |
|---|---|---|
| Payload/key tidak valid | `400` generik | tidak ada tulis |
| Validasi jawaban gagal | `400` generik | tidak ada tulis |
| Engine/validator hasil gagal sebelum RPC | `500` generik | tidak ada sesi parsial |
| RPC/DB gagal | `500` generik | transaksi rollback |
| Submit ulang | `200`, `duplicate:true`; hasil asli | first-write-wins |
| Sesi lama tanpa hasil | `200`, `result:null`, `not_recorded` | tanpa backfill |
| Kontrak historis tidak didukung/rusak | `200`, `result:null`, `unavailable` | log teknis tanpa data kesehatan |
| Tanpa token/validasi token gagal | `401` | |
| Sesi bukan milik pengguna | `404` | tidak membocorkan keberadaan |

Tidak ada pesan error/log yang memuat jawaban, Hb, atau `result`.

### 10.11 Presentasi hasil di frontend (Stage 6.4.6)

Frontend hanya menampilkan `result` yang sudah divalidasi backend. Tidak ada
`evaluateScreening()` atau aturan klinis di browser.

- `src/features/screening/ScreeningResultView.tsx` menampilkan hasil
  `available`: ringkasan, kualitas data, Hb, findings, warnings, dan follow-up
  dengan bahasa non-diagnostik. Kode finding/warning dipetakan ke label aman;
  kode tak dikenal mendapat penjelasan generik, bukan makna klinis baru.
- `out_of_scope` ditampilkan sebagai pesan administratif saja tanpa Hb/temuan/
  follow-up klinis.
- Status:
  - `available` → `ScreeningResultView`.
  - `not_recorded` → pesan bahwa sesi tidak memiliki hasil tersimpan; tidak
    dihitung ulang.
  - `unavailable` → pesan aman bahwa hasil tersimpan tidak dapat ditampilkan;
    tidak membocorkan detail validator/JSON.
- Halaman completion menampilkan hasil yang dikembalikan server, termasuk
  respons `duplicate` (hasil tersimpan pertama).
- Riwayat memakai `has_result` dan tidak mengambil JSON hasil penuh per item.
- Detail memuat hasil `available`, atau status `not_recorded`/`unavailable`,
  serta tetap menampilkan riwayat jawaban.
- Tidak ada UI admin layar hasil; endpoint admin tetap backend-only dan
  `explanation` masih `null`.

Verifikasi Stage 6.4.7:
- Viewport diperiksa: 360×800, 390×844, 768×1024, 1440×900 pada kuesioner,
  riwayat, detail hasil tersedia, detail hasil panjang, out-of-scope,
  not_recorded, dan unavailable.
- Tidak ditemukan overflow horizontal, teks terpotong, atau komponen tumpang
  tindih. Screenshot verifikasi disimpan di root kerja (tidak di-commit).
- Hierarki heading, role `status` untuk notice/loading konfirmasi, fokus keyboard,
  nama aksesibel tombol, dan urutan fokus diperiksa. Pemeriksaan kontras DOM
  kustom tidak menemukan kegagalan pada teks utama, badge, atau notice.
- Perbaikan: live region tersembunyi pada completion agar hasil async diumumkan;
  wording `not_recorded` dibuat netral (bukan hanya "sesi lama").
- Belum dilakukan: uji screen reader manual, zoom/reflow manual, dan uji
  perangkat fisik. Automated axe tidak tersedia di dependensi proyek.

## 11. Hybrid Explanation Integration (Stage 6.5.9)

Alur:

1. Frontend meminta `POST /api/screenings/:id/explanation` dengan token sesi.
2. Backend memverifikasi auth dan ownership, lalu membaca `screening_results`
   yang tersimpan.
3. `ScreeningResult` divalidasi memakai kontrak `hemosys-result/1.0`; Rule
   Engine tidak dihitung ulang.
4. Deterministic explanation dibangun lebih dulu sebagai baseline.
5. Jika `AI_EXPLANATION_ENABLED=true` **dan** privacy gate mengizinkan,
   orkestrator mencoba DeepSeek lalu MiMo. Default privacy gate menolak.
6. Kegagalan apa pun → deterministic explanation.
7. Frontend menampilkan penjelasan di halaman detail dan completion tanpa
   menyembunyikan hasil Rule Engine.

Komponen:
- `functions/api/screenings/[id]/explanation.ts`
- `src/features/screening/ScreeningExplanationView.tsx`
- `src/features/screening/explanation-display.ts`
- `getScreeningExplanation()` di `src/features/screening/api.ts`

Batasan:
- Tidak ada persistensi penjelasan dan tidak ada migration.
- AI tetap nonaktif secara default; free route tidak boleh menerima data
  kesehatan nyata.
- `explanation_source` ditampilkan; metadata provider/model tidak diekspos ke
  frontend.
- Endpoint mengembalikan `409` untuk sesi tanpa hasil valid.
