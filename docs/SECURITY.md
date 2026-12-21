# SIRANI — Security, Privacy & Child Data Protection

**Versi:** 1.0-draft

## 1. Data Protection by Design

SIRANI memproses data terkait kesehatan dan ditujukan antara lain kepada remaja usia 12–15 tahun. Perlakukan seluruh data skrining sebagai data sensitif. Terapkan minimisasi data, pembatasan tujuan, transparansi, kontrol akses, dan retensi terbatas.

Dokumen ini bukan pendapat hukum. Sebelum peluncuran, pengelola harus meminta peninjauan institusi/penasihat hukum terkait UU Perlindungan Data Pribadi, ketentuan pemrosesan data anak, persetujuan orang tua/wali, dan kewajiban lain yang berlaku di Indonesia.

## 2. Persetujuan dan Transparansi

- Tampilkan penjelasan dengan bahasa sesuai usia.
- Jelaskan tujuan pengumpulan, jenis data, penggunaan AI/provider, siapa yang dapat melihat data, masa retensi, dan cara meminta akses/koreksi/penghapusan.
- Rancang mekanisme persetujuan orang tua/wali sesuai hasil tinjauan hukum dan institusi.
- Jangan menganggap checkbox sederhana otomatis memenuhi seluruh kewajiban persetujuan.
- Simpan versi notice, waktu, status, dan bukti proses persetujuan minimum yang diperlukan.
- Jangan memaksa pengguna memberikan data yang tidak dibutuhkan.

Implementasi saat ini: tabel `consent_notices` + `consent_records` (actor_type, consent_method, evidence_ref, age_band, `purpose`). Penulisan consent hanya lewat server; client tidak dapat membuat klaim consent atau klaim consent wali. Versi notice divalidasi dengan foreign key dan endpoint menolak versi yang tidak aktif.

- Endpoint `GET/POST /api/account/consent` mencatat persetujuan `service` dan `health_data`; `actor_type`, `status`, `user_id`, `consent_method`, dan `age_band_at_consent` selalu ditentukan server. Field tak dikenal ditolak.
- Notis privasi draft (`sirani-privacy-2026-12-draft`, `/privacy`) dan halaman persetujuan (`/consent`) tersedia. Teks masih draft dan belum ditinjau hukum.
- `POST /api/screenings` gagal-closed: tanpa baris consent `granted` untuk versi notis aktif, request ditolak `403` sebelum body diproses. Keputusan dibaca dari database, bukan dari body.
- Purpose `ai_explanation` ada di skema tetapi belum diaktifkan.

**Verifikasi wali dan pemenuhan syarat consent untuk usia 12–15 tahun belum final** — menunggu tinjauan hukum/institusi (lihat `docs/PENDING_DECISIONS.md`). Persetujuan mandiri tidak dengan sendirinya memenuhi kewajiban consent pengguna di bawah umur. Detail ada di `docs/PRIVACY_DATA_GOVERNANCE.md`.

## 3. Autentikasi dan Otorisasi

- Gunakan Supabase Auth.
- Terapkan RLS pada seluruh tabel yang berisi data pengguna.
- Pengguna hanya dapat membaca/mengubah data miliknya.
- Admin menggunakan role server-side yang tidak dapat diubah oleh pengguna.
- Endpoint admin memeriksa izin pada setiap request.
- Gunakan MFA untuk admin bila tersedia.
- Hindari akun admin bersama.

Arsitektur akses admin: **server-only**. RLS tidak memberikan admin/super_admin akses baca langsung ke profil, sesi, jawaban, hasil, penjelasan, consent, age band, permintaan penghapusan, atau audit log. Backend Cloudflare Functions memverifikasi JWT dan role dari `user_roles` (service role), lalu membaca data dengan service role. Middleware bersama (`functions/api/admin/_lib/`) dipakai setiap endpoint; service-role key hanya ada di environment server. Akses data individual oleh admin wajib tercatat di `admin_audit_logs` **sebelum** data dibaca; bila pencatatan audit gagal, request gagal (fail closed).

Verifikasi token: `requireUser`/`requireAdmin` memanggil `auth.getUser(token)` sehingga signature/validitas token diverifikasi oleh Supabase Auth, bukan hanya decode payload. Klaim `auth_time`/`amr` baru dibaca setelah verifikasi itu berhasil. Mock lokal (`scripts/mock-supabase.mjs`) hanya men-decode payload tanpa verifikasi signature; hasil `test:runtime` **bukan** bukti autentikasi produksi.

Frontend auth (Stage 4.2):
- Browser hanya memakai `VITE_SUPABASE_ANON_KEY`; service-role key tidak boleh masuk bundle.
- Session dikelola Supabase SDK melalui storage klien dan dipulihkan dengan `getSession` + `onAuthStateChange`. Aplikasi tidak menulis/membaca token sendiri, tidak men-decode JWT sebagai bukti login, dan tidak menyimpan password.
- `ProtectedRoute`/`PublicOnlyRoute` hanya mengatur UX dan mencegah render konten protected sebelum sesi selesai diperiksa. Otorisasi data tetap wajib di RLS/backend; route guard tidak boleh dianggap sebagai kontrol akses.
- Redirect setelah login hanya menerima path aplikasi yang diizinkan (`/dashboard`, `/profile`, `/education`, `/screening`, `/screening/history`, `/screening/history/:id` dengan UUID) dan menolak URL eksternal/protocol-relative/kredensial. Registrasi, penanganan konfirmasi email, dan session restoration tidak berubah.
- Pesan login gagal bersifat generik agar tidak mengungkap apakah email terdaftar. Error mentah, token, dan detail jaringan tidak ditampilkan atau dicatat.
- Logout memakai `supabase.auth.signOut()`. Jika gagal, state lokal tidak boleh seolah-olah sudah keluar.
- Batas yang belum terverifikasi: pengiriman/kedaluwarsa email konfirmasi, refresh token/expiry nyata, rate limiting Auth, dan konfigurasi produksi Supabase. Mock tidak mengirim email dan tidak memverifikasi signature.

Otorisasi tambahan:
- Tulis `profile_age_bands` hanya lewat backend; client hanya membaca miliknya. Nilai adalah deklarasi mandiri, bukan verifikasi.
- Persetujuan/penolakan/rekonsiliasi `account_deletion_requests` hanya `super_admin` (`requireSuperAdmin` + `withSuperAdminAudit`). Admin tidak boleh meninjau permintaannya sendiri.
- Pengajuan penghapusan memerlukan **reautentikasi segar** (klaim `auth_time`/`amr` maksimal 10 menit — bukan hanya `iat`) dan frasa konfirmasi `HAPUS AKUN`.
- Eksekusi penghapusan memakai Auth Admin API dari backend; tidak ada cron/auto-delete. Operasi idempotent; bila Auth berhasil tetapi update status gagal, status tetap `approved` dan direkonsiliasi manual oleh super_admin.

Data skrining (Stage 4.4):
- `POST /api/screenings`: pemilik hanya ditentukan dari `requireUser`; `user_id` dari body ditolak, dan kontrak jawaban divalidasi penuh di server (tipe, kode pilihan, Q1–Q18 wajib, Q19–Q20 opsional/parsial, key tidak dikenal ditolak). Penyimpanan memakai wrapper publik `public.submit_screening` (security definer, `search_path = ''`, EXECUTE hanya `service_role`) yang mendelegasikan ke `private.submit_screening` (idempoten per `client_request_id`) agar sesi + jawaban tersimpan atomik dan tidak terjadi duplikasi akibat pengiriman ulang. Schema `private` tidak diekspos PostgREST.
- `GET /api/screenings` dan `GET /api/screenings/:id`: hanya sesi dengan `user_id =` sesi aktif yang dikembalikan; detail milik pengguna lain dijawab `404` agar tidak membocorkan keberadaan data. Tidak ada audit di endpoint non-admin; jawaban kuesioner tidak pernah masuk metadata audit maupun log.

Frontend akun (Stage 4.5):

- Semua baca/tulis akun memakai `GET/PUT /api/account/age-band` dan `GET/POST/DELETE /api/account/deletion-request` dengan token sesi; frontend **tidak pernah menulis langsung ke Supabase**. `user_id` selalu ditentukan server (`requireUser`), bukan dari body.
- Kelompok usia hanya ditampilkan/diubah lewat backend; nilai adalah deklarasi mandiri, tidak ada penyimpanan DOB, tidak diinferensikan dari jawaban, dan tidak memblokir akun. Tampilan hanya diperbarui setelah respons sukses.
- Penghapusan akun: UI hanya membaca status milik sendiri dan mengirimkan permintaan/disetujui tidak dari browser. Tidak ada tombol persetujuan mandiri dan tidak ada jalan pintas di sekitar alur `super_admin`. UI tidak menampilkan `failure_code`/repeat detail audit internal; status `failed` hanya ditampilkan sebagai label generik. Respon `403` karena sesi tidak fresh (`auth_time`/`amr` > 10 menit) ditampilkan tanpa simulasi sukses.
- Mock Auth lokal menyertakan `auth_time`/`amr` pada token sesi agar alur pengajuan hapus dapat diuji UI; mock me-refresh `auth_time` pada refresh token (tidak seperti Supabase asli). Hasil ini bukan bukti perilaku reautentikasi produksi.

## 4. Secret Management

- TokenHarbor API key dan Supabase service-role key hanya di server secret store.
- Jangan commit `.env`.
- Sediakan `.env.example` tanpa nilai rahasia.
- `.env.local` untuk frontend dan `.dev.vars` untuk Functions lokal di-ignore Git. Jangan membangun artefak production dengan `.env.local` yang menunjuk mock/localhost.
- `.dev.vars` (runtime Functions lokal) di-ignore Git; `.dev.vars.example` hanya berisi nilai mock.
- Rotasi secret jika terpapar.
- Jangan menulis token, password, atau data sensitif ke log.
- Konfigurasi server divalidasi saat runtime (`createAdminClient` gagal cepat bila `SUPABASE_URL`/`SUPABASE_SERVICE_ROLE_KEY` kosong). Secret server tidak boleh berawalan `VITE_`.
- Pemisahan environment (development/testing/production) dan variabelnya didokumentasikan di `docs/ENVIRONMENTS.md`.

## 5. Data Minimization dan AI

- Jangan mengirim identitas langsung ke TokenHarbor.
- Kirim temuan minimum yang diperlukan untuk penjelasan.
- Tinjau ketentuan retensi/pemrosesan data pihak ketiga.
- Jangan memasukkan data pengguna ke analytics pihak ketiga tanpa dasar dan persetujuan yang sesuai.

## 6. Audit

Catat:
- akses admin ke daftar responden dan detail skrining;
- ekspor data;
- perubahan role;
- perubahan konten edukasi;
- perubahan konfigurasi aturan/prompt;
- tindakan penghapusan atau koreksi.

Audit log harus memiliki akses terbatas dan tidak memuat isi data sensitif secara berlebihan.

Aturan implementasi saat ini (migrasi 0004–0005):
- `admin_audit_logs` hanya ditulis server dan hanya dibaca melalui backend; client tidak memiliki grant/policy baca.
- `metadata` dibatasi allowlist key skalar: `count`, `format`, `page`, `page_size`, `period`, `reason`, `result`, `status`. Trigger database menolak key lain (mis. nama/email) dan nilai non-skalar. Nama, email, jawaban kuesioner, nilai Hb, dan data kesehatan dilarang masuk metadata.
- Audit ditulis sebelum operasi sensitif; kegagalan menulis audit menggagalkan operasi (fail closed). Ini berlaku untuk daftar/detail responden, daftar permintaan penghapusan, pengajuan/pembatalan permintaan oleh pengguna, dan persetujuan/penolakan/rekonsiliasi oleh super_admin.
- Aksi audit baru: `view_deletion_requests`, `review_deletion_request`; permintaan pengguna memakai `delete_account` dengan metadata `status`/`reason`.
- Endpoint skrining **pengguna** (`POST`/`GET /api/screenings`) tidak menulis audit dan tidak mencatat jawaban; akses admin ke sesi/jawaban tetap memakai `view_screening_detail` + `listRespondents` dengan metadata terbatas (tanpa Hb/antropometri/jawaban).
- Residual risk: operator dengan akses SQL Editor atau service-role key dapat membaca data tanpa audit aplikasi. Akses ini harus dibatasi pada operator tepercaya, dirotasi, dan tunduk pada prosedur internal; bukan jalur produk.

## 6a. Age Band (keputusan: deklarasi mandiri)

Keputusan pemilik program: gunakan **kelompok usia** (`under_12`, `12_15`, `16_17`, `18_plus`) di tabel `profile_age_bands`, bukan tanggal/tahun lahir. Q1 kuesioner tetap ada sebagai usia konteks sesi dan tidak diganti.

- Nilai bersifat **self-declared**; bukan verifikasi usia/identitas. Jangan diperlakukan sebagai bukti.
- Penulisan hanya lewat backend; client hanya membaca miliknya.
- Belum ada pemblokiran fitur atau kewajiban consent wali yang diaktifkan berdasarkan band. Status kelayakan per kelompok masih menunggu kebijakan institusi (`docs/PENDING_DECISIONS.md`).
- Data band tidak boleh dipakai untuk aturan klinis apa pun.

## 7. Ekspor

- Batasi ekspor pada admin yang diberi izin.
- Minta filter/periode dan alasan bila sesuai kebijakan.
- Catat siapa, kapan, jenis data, dan cakupan ekspor.
- Hindari memasukkan identitas langsung kecuali benar-benar diperlukan.
- Statistik kelompok kecil perlu disembunyikan atau digabung.

## 8. Retensi dan Penghapusan

Tetapkan jadwal retensi untuk profil, sesi skrining, hasil, log TTD, AI explanation, audit log, dan backup. Terapkan permintaan akses/koreksi/penghapusan sesuai kebijakan dan hukum. Penghapusan harus memperhitungkan backup serta data turunan.

Alur permintaan penghapusan akun sudah diimplementasikan (tabel `account_deletion_requests`, endpoint pengguna, persetujuan super_admin, audit fail closed, idempotent/rekonsiliasi). **Tidak ada penghapusan otomatis/cron dan belum ada masa retensi final**; opsi retensi/backup ada di `docs/PENDING_DECISIONS.md` dan menunggu keputusan pemilik program/penanggung jawab privasi.

Dampak penghapusan: cascade `auth.users` menghapus profil, role, consent, sesi/jawaban/hasil/penjelasan, jadwal/log TTD. Audit log dipertahankan (aktor menjadi null). Backup/PITR tetap menyimpan salinan sampai masa simpan provider berakhir; ini harus dijelaskan di notis privasi dan kebijakan retensi. Penghapusan akun **tidak** dipicu otomatis dan tidak menghapus backup.

Audit lengkap ada di `docs/DATA_RETENTION.md` dan `docs/BACKUP_RECOVERY.md`.
Temuan penting: bukti consent ikut terhapus oleh cascade (keputusan retensi
masih menunggu), dan cascade belum diuji end-to-end di Postgres nyata.

## 9. Keamanan Aplikasi

- HTTPS.
- Validasi input di server.
- Proteksi CSRF sesuai arsitektur autentikasi.
- CORS allowlist.
- Rate limiting.
- Proteksi terhadap XSS, SQL injection, IDOR, dan privilege escalation.
- Dependensi diperbarui dan dipindai.
- Error response tidak membocorkan stack trace/secret.
- Backup dan prosedur pemulihan diuji.
- Pisahkan environment development dan production.

Operasional: `docs/OPERATIONS_RUNBOOK.md` dan `docs/INCIDENT_RESPONSE.md`.
`GET /api/health` hanya liveness dan tidak memuat secret/versi. Log server
terstruktur (`functions/api/_lib/log.ts`) membuang PII/data kesehatan; error 5xx
mencatat hanya `errorType`, bukan pesan mentah. Monitoring/alert otomatis
**belum aktif** dan belum diverifikasi.

## 10. Checklist Rilis

- [ ] RLS seluruh tabel diuji dengan dua akun berbeda.
- [ ] Pengguna biasa tidak dapat mengakses endpoint admin.
- [ ] Role tidak dapat dipalsukan melalui request body.
- [ ] Hanya super_admin dapat menyetujui/menolak penghapusan; self-approval ditolak.
- [ ] Pengajuan penghapusan menolak sesi tanpa `auth_time`/`amr` segar dan frasa salah.
- [ ] Client tidak dapat insert/update/delete pada `profile_age_bands`/`account_deletion_requests`; admin pun tidak membaca via client.
- [ ] Penghapusan idempotent; rekonsiliasi diuji saat update status gagal.
- [ ] TokenHarbor key tidak terlihat di browser.
- [ ] Ekspor tercatat.
- [ ] Penghapusan akun/data diuji.
- [ ] Consent/privacy flow ditinjau.
- [ ] Data anak dan penggunaan provider eksternal ditinjau secara hukum/institusi.
- [ ] Kebijakan retensi dan backup disahkan.
- [ ] Penanganan insiden ditetapkan.

## 11. Hybrid Explanation Endpoint (Stage 6.5.9)

- `POST /api/screenings/:id/explanation` wajib token valid dan memverifikasi
  ownership lewat `screening_sessions.user_id`.
- `user_id`, provider, dan model tidak dapat dipilih dari frontend.
- Endpoint hanya membaca `screening_results`; tidak menulis database dan tidak
  mengubah Rule Engine result.
- Privacy gate default **menolak**; AI tidak aktif secara default.
- API key TokenHarbor tetap hanya di backend. Respons endpoint tidak memuat
  provider/model/metadata internal.
- Frontend hanya menerima ringkasan, findings explanation, education links,
  next steps, consistency notes, disclaimer, dan `explanation_source`.
- Loading/error state tidak menyembunyikan hasil skrining.
- Tidak ada raw prompt/response AI yang disimpan atau dicatat.
- Free route TokenHarbor tidak boleh dipakai untuk data kesehatan nyata.
- Uji yang tersedia memakai mock provider dan synthetic fixture; belum ada
  persetujuan untuk data kesehatan nyata.

## 12. Rate Limiting dan Security Headers (Stage 7.3)

### Rate limiting

Arsitektur yang dipilih: **Pages Functions → Service Binding → sidecar Worker
`sirani-rate-limiter` → Workers Rate Limiting bindings**. Implementasi:

- `functions/api/_lib/rate-limit.ts`: adapter di Pages Functions. Memanggil sidecar
  melalui `env.RATE_LIMIT_SERVICE.fetch()` dengan `POST /check`.
- `workers/sirani-rate-limiter/`: Worker sidecar tanpa route publik
  (`workers_dev: false`, `preview_urls: false`, tanpa `routes`). Binding rate limit
  dideklarasikan di `workers/sirani-rate-limiter/wrangler.jsonc`; **bukan** di
  `wrangler.jsonc` Pages.
- `shared/rate-limit-policy.ts`: sumber kebijakan kategori yang dipakai adapter dan
  sidecar.

Sidecar hanya menerima `category` dan `identifier_hash` (SHA-256 hex lowercase dari
identifier). Identifier mentah (user ID, IP, email, token), jawaban, hasil, atau data
kesehatan tidak boleh dikirim atau diterima. Untuk kategori `auth`, identifier adalah
`CF-Connecting-IP`; `X-Forwarded-For` tidak dipercaya. Key binding sidecar adalah
`<category>:<hash>`, dengan binding/namespace terpisah per kategori. Sidecar tidak
melakukan logging identifier, key, body, atau detail error.

| Kategori | Binding sidecar | Namespace | Key | Batas | Endpoint |
|---|---|---|---|---|---|
| `auth` | `RATE_LIMIT_AUTH` | `730101` | IP (`CF-Connecting-IP`) | 30/60 detik | account: consent GET/POST, age-band, deletion GET, role GET |
| `screening_submit` | `RATE_LIMIT_SCREENING` | `730102` | `user_id` | 10/60 detik | `POST /api/screenings/v2` |
| `consent` | `RATE_LIMIT_CONSENT` | `730103` | `user_id` | 10/60 detik | `POST /api/account/consent` |
| `ttd_write` | `RATE_LIMIT_TTD` | `730104` | `user_id` | 30/60 detik | `PUT /api/ttd/schedule`, `POST/DELETE /api/ttd/logs` |
| `ai_explanation` | `RATE_LIMIT_AI` | `730105` | `user_id` | 10/60 detik | `POST /api/screenings/:id/explanation` |
| `deletion` | `RATE_LIMIT_DELETION` | `730106` | `user_id` | **5/60 detik** | `POST/DELETE /api/account/deletion-request` |

**Kontrak adapter dan validasi respons:**

- Adapter melakukan SHA-256 terhadap identifier sebelum dikirim; sidecar memvalidasi
  method, path `/check`, `content-type: application/json`, ukuran body, field yang
  diizinkan, kategori, dan format hash 64 hex lowercase. Payload asing/mentah ditolak.
- `200 { "success": true }` → request dilanjutkan.
- `200 { "success": false }` → **429** dengan pesan tetap
  `Terlalu banyak permintaan. Coba lagi nanti.`.
- Binding tidak ada/tidak valid, sidecar error/timeout, status non-200, content-type
  bukan JSON, JSON rusak, atau `success` bukan boolean (`{}`, `null`, string, angka)
  adalah **kegagalan limiter**, bukan 429. Dalam mode wajib hasilnya **503** dengan
  pesan tetap `Pembatas permintaan belum tersedia. Coba lagi nanti.`; dalam mode
  opsional request fail-open. Kegagalan Service Binding tidak pernah fallback ke
  binding native.
- Binding native `RATE_LIMIT_*`/`RATE_LIMIT` hanya dipertahankan untuk kompatibilitas
  lokal/testing dan tetap divalidasi ketat. Service Binding diprioritaskan di atasnya.

**Mode dan fail-safe:**

- Default **opsional**: local/dev/testing fail-open bila limiter tidak ada atau gagal.
- **Wajib** aktif bila `RATE_LIMIT_ENFORCEMENT=required`, atau `ENVIRONMENT=production`.
  `RATE_LIMIT_ENFORCEMENT=optional` menang untuk memaksa fail-open.
- `unavailableRateLimitCategories(env)` dipakai untuk diagnostik kategori yang belum
  punya limiter.
- Tidak ada logging pada jalur rate limit agar key/PII tidak bocor.

**Endpoint tanpa limiter aplikasi:** `GET /api/screenings`, `GET /api/screenings/:id`,
`GET /api/ttd`, `GET /api/health`, dan seluruh endpoint admin (`/api/admin/*`).
Rekomendasi audit (belum diimplementasikan, perlu keputusan terpisah):

- **Verifikasi token/expensive lookup:** pada endpoint user-scoped, `requireUser`
  berjalan sebelum limiter per-user; token tidak valid tetap memanggil Supabase Auth.
  Mitigasi yang tidak merusak isolasi per-user: rule WAF/edge per-IP untuk `/api/*`
  atau limiter `auth` IP yang ditempatkan sebelum verifikasi token; jangan memakai
  satu key global untuk semua pengguna.
- **GET data pengguna:** tambahkan limiter `auth` IP atau kategori baca per-user
  setelah kebijakan disetujui; jangan menambah limiter tanpa menguji dampak UX.
- **Admin:** pertahankan `requireAdmin`/`requireSuperAdmin` dan audit fail-closed
  sebelum membaca data sensitif; tambahkan WAF/Managed Challenge dan/atau limiter
  admin sebagai defense-in-depth.
- **Health publik:** risiko rendah; lindungi di edge/WAF bila diperlukan, bukan
  limiter per-user.

**Keterbatasan rate limiting Cloudflare:**

- Batas Workers Rate Limiting bersifat **approximate dan per-location** (per-colo),
  bukan global; trafik tersebar antar lokasi bisa melewati batas total. Periode hanya
  10 atau 60 detik. Batas ketat lintas-lokasi membutuhkan Durable Objects.
- Rate limiting adalah lapisan tambahan di belakang autentikasi, bukan pengganti
  otorisasi. Login/registrasi tetap ditangani Supabase Auth; atur rate limit Auth di
  Supabase/WAF.
- Namespace ID harus unik dalam akun Cloudflare. Preflight read-only menemukan
  satu Worker (`zakijauhr-portfolio`) dengan 0 binding dan Worker
  `sirani-rate-limiter` belum ada, sehingga `730101`–`730106` belum dipakai;
  verifikasi ulang sebelum deployment.
- Angka pada `RATE_LIMIT_POLICIES` dan config sidecar harus konsisten; dijaga oleh
  `tests/unit/rate-limit-config.test.ts`.

**Local, Preview, dan Production:**

- Local: terminal 1 jalankan `npm run rate-limiter:dev`; terminal 2 jalankan
  `npx wrangler pages dev dist --service RATE_LIMIT_SERVICE=sirani-rate-limiter`
  (setelah `npm run build`). Wrangler 4.86.0 mensimulasikan binding rate limit lokal.
  Smoke test lokal terverifikasi: 30 request pertama ke endpoint `auth` lolos ke
  pengecekan autentikasi (401) dan request berikutnya 429, tanpa 503. Local rate
  limit tidak membuktikan perilaku Production. Test unit memakai mock Service
  Binding; mock bukan pengganti sidecar nyata.
- Preview dan Production adalah deployment terpisah dan **belum dilakukan**.
  `wrangler.jsonc` Pages sudah disiapkan untuk Preview: `name` menjadi
  `hemosys-web` dan `env.preview.services` memasang `RATE_LIMIT_SERVICE` →
  `sirani-rate-limiter`. Tidak ada `services` top-level, `env.production.services`,
  atau `ratelimits` pada config Pages; konfigurasi Production tidak berubah.
- Konfigurasi Cloudflare Preview belum diterapkan: sidecar belum di-deploy, Service
  Binding belum aktif, dan environment Preview belum memiliki env var/secret.
  Setelah persetujuan, deploy sidecar tanpa route publik, verifikasi ulang
  namespace ID, terapkan binding Preview, lalu isi env Preview terpisah
  (`ENVIRONMENT=preview`, variabel Supabase/frontend Preview). Set
  `RATE_LIMIT_ENFORCEMENT=required` hanya setelah binding terverifikasi, lalu uji
  429/503 dan tidak ada mutasi data. `AI_EXPLANATION_ENABLED` tetap OFF.
- Production memerlukan persetujuan terpisah; jangan mengaktifkan
  `ENVIRONMENT=production` atau `RATE_LIMIT_ENFORCEMENT=required` di Production
  sebelum sidecar terpasang dan terverifikasi.

Selama sidecar belum terpasang dan diverifikasi, rate limiting Preview dan
Production **belum aktif**. Jangan mengklaim rate limiting aktif sebelum deployment
dan verifikasi tersebut selesai.

### HTTP security headers

Sumber tunggal template ada di `src/lib/security/headers-template.ts`; plugin
Vite (`vite.config.ts`) meng-emit `dist/_headers` saat build. Karena bukan file
`public/` statis, `connect-src` dapat ditulis dengan origin sebenarnya. Untuk
semua aset statis dipasang:

- `Content-Security-Policy`: `default-src 'self'`, `script-src 'self'` (tanpa
  `unsafe-inline`/`unsafe-eval`), `style-src 'self' 'unsafe-inline'`,
  `img-src 'self' data: blob:`, `connect-src 'self' <origin Supabase + wss>`
  (wildcard hanya fallback), `object-src 'none'`, `base-uri 'self'`,
  `frame-ancestors 'none'`, `form-action 'self'`, `upgrade-insecure-requests`.
- `Strict-Transport-Security`, `X-Content-Type-Options: nosniff`,
  `X-Frame-Options: DENY`, `Referrer-Policy`,
  `Permissions-Policy`, `X-XSS-Protection: 0`, `Cross-Origin-Opener-Policy`.
- Cache-Control untuk `/assets/*` dan `/infographics/*`.

Alasan kompatibilitas:

- `style-src 'unsafe-inline'` diperlukan karena React memakai atribut `style`
  dinamis (mis. lebar progress). Script tetap tanpa `unsafe-inline`/`eval`
  karena hasil build Vite hanya memuat skrip eksternal.
- `connect-src` memakai origin Supabase sebenarnya dari `VITE_SUPABASE_URL`
  saat build (termasuk **custom/self-hosted Supabase domain**), plus versi
  `wss://`. Origin tambahan dapat diberikan lewat `VITE_CSP_CONNECT_SRC`
  (dipisah koma; hanya http/https/ws/wss yang diterima). Wildcard
  `https://*.supabase.co` hanya fallback bila URL tidak tersedia saat build.
  Ini menghindari kebutuhan mengedit header manual untuk custom domain.
- `_headers` hanya berlaku untuk aset statis. Respons API menetapkan
  `X-Content-Type-Options: nosniff` dan `Referrer-Policy: no-referrer` lewat
  helper `json()` di `functions/api/admin/_lib/guard.ts`.
- `_headers` diuji lewat `tests/unit/security-headers.test.ts` dan runtime
  (`scripts/runtime-check.mjs`) pada respons halaman dan API.

### Keputusan rate limiting production (Stage 7.6)

Keputusan arsitektur: **sidecar Worker + Service Binding**, bukan WAF sebagai
mekanisme utama aplikasi. Alasan: binding native `ratelimits` tidak didukung config
Pages pada Wrangler 4.86.0; sidecar Worker dapat memakai Workers Rate Limiting
bindings per kategori dan tetap memisahkan logika rate limit dari Pages Functions.

| Opsi | Status | Catatan |
|---|---|---|
| Sidecar Worker + Service Binding | **Dipilih** | Binding per kategori, Service Binding internal, tanpa route publik; tetap approximate/per-location |
| WAF Rate Limiting Rules | Pelengkap | Cocok untuk burst/IP dan `/api/admin/*`; bukan pengganti limiter per-user |
| KV counter | Tidak dipilih | Eventual consistency; tidak diperlukan saat ini |
| Durable Objects | Cadangan | Untuk batas ketat lintas-lokasi bila nanti dibutuhkan |
| Pindah API ke Worker | Tidak dipilih | Perubahan arsitektur besar; tidak diperlukan |

Deployment sidecar, aktivasi Service Binding Preview, dan pengaktifan mode wajib di
Preview/Production memerlukan persetujuan terpisah. Sampai itu selesai, rate limiting
Preview dan Production **belum aktif**; `RATE_LIMIT_ENFORCEMENT=required`/
`ENVIRONMENT=production` tidak boleh diaktifkan di Production. Tidak ada layanan
berbayar yang ditambahkan.
