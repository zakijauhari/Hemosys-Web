# SIRANI — Environment Architecture & Local-First Development

Status: frontend lokal/staging. Proyek staging Supabase Cloud sudah terhubung
dan migrasi 0001–0008 diterapkan. Frontend staging memakai kredensial
publishable di `.env.staging.local` (gitignored).

## 1. Pemisahan environment

| Aspek | Development | Testing | Production |
|---|---|---|---|
| Frontend | Vite dev server lokal + Supabase SDK | Vitest (Node + jsdom untuk auth UI) + build Vite | Cloudflare Pages |
| API | Pages Functions lokal (`wrangler pages dev`) atau tidak dijalankan | Unit test Functions (Vitest, client dimock) | Cloudflare Pages Functions |
| Database | PGlite in-memory (migration + RLS) | PGlite (database kosong setiap run) | Supabase PostgreSQL |
| Auth | Mock GoTrue subset di `:54321`; bukan Auth nyata | Mock auth service + subset GoTrue | Supabase Auth |
| AI | Tidak dipanggil | Contract test dengan response mock | TokenHarbor dari backend |
| Secret | `.dev.vars` lokal (tidak di-commit) | Dummy string | Cloudflare secret store |
| Data | Sintetis saja | Sintetis saja | Data responden nyata (setelah persetujuan) |

Business logic tidak boleh bergantung pada lingkungan. Perpindahan dari lokal
ke Supabase Cloud hanya mengganti nilai environment, bukan kode. Konfigurasi
build/deploy Cloudflare Pages (SPA fallback, env, rollback) ada di
`docs/DEPLOYMENT.md`.

## 2. Variabel dan validasi

| Variabel | Dipakai | Prefix | Catatan |
|---|---|---|---|
| `VITE_SUPABASE_URL` | frontend | `VITE_` | URL proyek |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | frontend | `VITE_` | Kunci publik (`sb_publishable_...`); aman di browser bersama RLS |
| `VITE_SUPABASE_ANON_KEY` | frontend | `VITE_` | Alias lama/mock lokal; dipakai bila publishable tidak ada |
| `SUPABASE_URL` | backend Functions | tanpa `VITE_` | Nilai yang sama dengan frontend |
| `SUPABASE_SERVICE_ROLE_KEY` | backend Functions | tanpa `VITE_` | **Rahasia**; bypass RLS |
| `TOKENHARBOR_API_KEY` | backend Functions | tanpa `VITE_` | **Rahasia** |
| `TOKENHARBOR_BASE_URL` | backend Functions | tanpa `VITE_` | Endpoint provider (https) |
| `TOKENHARBOR_MODEL` | backend Functions | tanpa `VITE_` | Nama model (legacy; dipakai bila primary/secondary tidak diisi) |
| `TOKENHARBOR_TIMEOUT_MS` | backend Functions | tanpa `VITE_` | Timeout 1000–30000 ms; default 8000 |
| `TOKENHARBOR_PRIMARY_MODEL` | backend Functions | tanpa `VITE_` | Model utama V2 (default `deepseek-v4.1-flash:free`) |
| `TOKENHARBOR_SECONDARY_MODEL` | backend Functions | tanpa `VITE_` | Model cadangan V2 (default `mimo-v2.6-flash:free`) |
| `TOKENHARBOR_PRIMARY_TIMEOUT_MS` | backend Functions | tanpa `VITE_` | Timeout primary (1000–30000 ms) |
| `TOKENHARBOR_SECONDARY_TIMEOUT_MS` | backend Functions | tanpa `VITE_` | Timeout secondary (1000–30000 ms) |
| `AI_EXPLANATION_ENABLED` | backend Functions | tanpa `VITE_` | Kill switch AI Explanation; `true` = aktif (default OFF). Butuh consent `ai_explanation` + privacy gate + TokenHarbor |
| `RATE_LIMIT_ENFORCEMENT` | backend Functions | tanpa `VITE_` | `required` mewajibkan limiter (503 bila tidak ada); default/`optional` fail-open untuk local/dev/testing |
| `ENVIRONMENT` | backend Functions | tanpa `VITE_` | `production` membuat rate limiting wajib; nilai lain non-production |
| `VITE_CSP_CONNECT_SRC` | build frontend | `VITE_` | Origin tambahan untuk CSP `connect-src` (dipisah koma); opsional |

Binding rate limiting (bukan env var): `RATE_LIMIT_SERVICE` adalah Service Binding
Pages ke Worker sidecar `sirani-rate-limiter` (`workers/sirani-rate-limiter/`).
Konfigurasi repo sudah menyiapkannya hanya untuk Preview melalui
`env.preview.services` di `wrangler.jsonc` (`name: hemosys-web`); tidak ada
`services` top-level, `env.production.services`, atau `ratelimits` di config Pages.
Konfigurasi Cloudflare Preview belum diterapkan dan sidecar belum di-deploy; Preview
juga belum memiliki env var/secret. Jalankan sidecar lokal dengan
`npm run rate-limiter:dev`. Lihat `docs/SECURITY.md` §12.

Aturan:

- Secret tidak pernah memakai prefix `VITE_`, tidak masuk repo, tidak masuk log.
- `.env.example` hanya placeholder.
- Validasi runtime: `createAdminClient` gagal cepat bila `SUPABASE_URL` atau
  `SUPABASE_SERVICE_ROLE_KEY` kosong.
- Jangan menaruh service-role key/TokenHarbor key di `.env` root yang dibaca
  Vite. Untuk Functions lokal gunakan `.dev.vars`.
- Resolver frontend (`src/lib/supabase/config.ts`) menolak kunci `sb_secret_...`
  maupun JWT ber-role `service_role`, sehingga secret server tidak bisa ikut
  ter-bundle tanpa sengaja.

Konfigurasi per environment disimpan di secret store masing-masing:

- Development: `.dev.vars` (gitignored) + `.env.local` frontend (mock Supabase).
- Staging: `.env.staging.local` (gitignored) berisi `VITE_SUPABASE_URL` dan
  `VITE_SUPABASE_PUBLISHABLE_KEY` project staging; jalankan `npm run dev:staging`
  atau `npm run build:staging`. Mode `staging` menimpa nilai mock di `.env.local`.
- Testing/CI: environment variables CI; nilai dummy untuk unit test.
- Production: Cloudflare Pages environment variables + secrets; Supabase
  dashboard untuk konfigurasi Auth.

## 3. Local-first workflow

```bash
npm install
cp .env.example .env.local      # isi VITE_* lokal; secret server tidak perlu
npm run runtime:mock            # mock Supabase + Auth subset di :54321
npm run dev                     # frontend :5173
npm run check:db                # semua migration (termasuk 0014 screening V2) dari DB kosong + RLS (PGlite)
npm test                        # unit/integration test (Vitest)
npm run typecheck               # TS strict frontend + Functions
npm run build                   # typecheck + build produksi
```

Untuk frontend auth lokal, `.env.local` berisi nilai mock:

```dotenv
VITE_SUPABASE_URL=http://127.0.0.1:54321
VITE_SUPABASE_PUBLISHABLE_KEY=local-mock-anon-key
```

File itu di-ignore Git. Jangan memakai `.env.local` tersebut untuk build yang
akan dipublikasikan, karena URL mock akan tertanam di bundle. Build production
harus memakai environment Supabase yang sebenarnya.

Yang benar-benar diuji lokal:

- Urutan seluruh migration pada database kosong; constraint, FK, trigger,
  index, RLS, grant dasar.
- Isolasi data antarpengguna dan larangan tulis client untuk consent, age
  band, permintaan hapus akun.
- Logika backend yang tidak butuh jaringan: sanitasi audit, otorisasi role,
  cek reautentikasi (`auth_time`/`amr`), transisi status penghapusan,
  idempotensi/rekonsiliasi, validasi input.
- Pusat edukasi Stage 4.6: konten statis di bundle, tanpa env var, tabel,
  endpoint, atau layanan tambahan; dapat dibuka tanpa login pada Vite lokal.

### 3.1 Runtime lokal (Stage 3.5)

Prasyarat: Node >=20.3. Wrangler dipin ke `4.86.0` karena versi lebih baru
mewajibkan Node >=22. `npm install` memakai `.npmrc` (`legacy-peer-deps`)
karena peer opsional `@cloudflare/workers-types` di Wrangler masih `^4`
sementara proyek memakai v5; peer itu tidak dipakai runtime.

```bash
npm run build                     # wajib sebelum Pages/runtime
npm run runtime:mock              # mock Supabase test-only di :54321
npm run dev:pages                 # Pages + Functions asli di :8788 (.dev.vars)
npm run dev                       # Vite di :5173, proxy /api -> :8788
npm run test:runtime              # otomatis: Wrangler :8799 + mock ephemeral
```

- `test:runtime` membuat prosesnya sendiri, memakai port terpisah, menunggu
  siap, menangkap stdout/stderr, lalu mematikan hanya proses yang ia buat.
  Server manual di :5173/:8788/:54321 tidak disentuh.
- Mock `scripts/mock-supabase.mjs` hanya meniru subset Auth/PostgREST/Auth
  Admin API, **tidak memverifikasi signature JWT**, dan tidak boleh dipakai
  sebagai backend production. `.dev.vars` hanya untuk lokal (dari
  `.dev.vars.example`) dan tidak masuk Git.
- Mock Auth mendukung password grant, signup (tanpa session, untuk menguji
  tampilan konfirmasi email), refresh, logout, dan CORS terbatas pada origin
  loopback `:5173`/`:8788`. Mock **tidak mengirim email** dan tidak menyediakan
  endpoint konfirmasi maupun recovery; alur tersebut diuji dengan mock service
  di unit/component test. Konfigurasi production ada di `docs/AUTH_SETUP.md`.
  Akun seed
  `uji-a@contoh.test` sampai `uji-d@contoh.test` memakai password dummy lokal
  `Uji12345!`; hanya untuk mock, bukan kredensial nyata. Akun hasil signup tidak
  dapat dipakai login karena status email belum dikonfirmasi.
- Rute `/api/*` tak dikenal ditangkap `functions/api/[[path]].ts` dan
  mengembalikan JSON 404, bukan fallback HTML.
- Mock `scripts/mock-supabase.mjs` juga meniru rute skrining yang diperlukan
  runtime lokal: `GET/POST /rest/v1/screening_sessions` (order/range/count),
  `GET /rest/v1/screening_answers` (urut per `question_number`/`sub_field`),
  dan RPC `POST /rest/v1/rpc/submit_screening` (atomik + idempoten). Di Supabase
  nyata, RPC itu adalah wrapper publik terbatas `service_role`. Ada
  `client_request_id` khusus (`...f0`) yang membuat RPC mock gagal 500 untuk
  menguji jalan fail — khusus uji, bukan perilaku produksi.
- Halaman profil memakai endpoint `GET/PUT /api/account/age-band` dan
  `GET/POST/DELETE /api/account/deletion-request`; mock menyediakan tabel
  `profile_age_bands` dan `account_deletion_requests` yang cukup untuk alur
  UI (baca, simpan, ajukan, batalkan) tanpa Supabase Cloud.
- Token sesi mock menyertakan klaim `auth_time`/`amr` sehingga pengajuan
  penghapusan akun (yang butuh reautentikasi segar) dapat diuji lewat UI.
  Mock me-refresh `auth_time` saat refresh token (Supabase asli
  mempertahankan waktu autentikasi awal) — simpanan sintetis, bukan bukti
  perilaku GoTrue produksi.
- `wrangler.jsonc` memakai compatibility date `2026-05-03`, tanggal terbaru
  yang didukung workerd pada Wrangler 4.86.0.

Yang hanya dimock: `SupabaseClient` (Auth, query, Auth Admin API) di unit test.
Mock hanya untuk pengujian; implementasi final tetap memakai Supabase.

Yang tidak dapat diuji tanpa Supabase: login/signup terhadap GoTrue nyata,
pengiriman dan expiry email konfirmasi, refresh token/expiry sesi nyata,
rate limiting Auth, JWT asli dan perilaku `auth_time`/`amr` sungguhan
(mock menyediakan nilai sintetis untuk menguji alur UI), PostgREST/grant,
Auth Admin API `deleteUser`, RLS dengan klaim JWT asli, backup/PITR.

### 3.2 Runtime staging (frontend + Functions nyata)

Frontend staging memakai `.env.staging.local` (URL + publishable key). Backend
Functions memakai `.dev.vars` (URL staging + service-role key, gitignored).
Jangan mencampur keduanya dengan nilai mock. Untuk deployment Cloudflare Pages
staging (project/branch/env), lihat `docs/STAGING_DEPLOYMENT.md`.

```bash
npm run build:staging       # dist dengan env staging
npm run dev:pages           # terminal A: Functions + dist di :8788 (.dev.vars)
npm run dev:staging         # terminal B: Vite :5173, proxy /api -> :8788
```

Buka `http://127.0.0.1:5173`. `npm run test:runtime` tetap membuat mock
ephemeral sendiri lewat `--binding`, sehingga tidak terpengaruh `.dev.vars`.

Untuk backend staging, gunakan legacy `service_role` key yang tersedia di
Dashboard (JWT) karena implementasi `@supabase/supabase-js` 2.109.0 dan
`auth.getUser(token)` sudah terbukti dengan format itu. Format baru
`sb_secret_...` belum diuji pada backend ini; jangan mengganti tanpa verifikasi.

## 4. Evaluasi Supabase CLI local stack

| Fitur | PGlite (`npm run check:db`) | Supabase CLI local stack |
|---|---|---|
| Migration SQL, constraint, trigger, index | Ya | Ya |
| RLS + `auth.uid()` | Ya, tiruan `current_setting` | Ya, JWT asli |
| Auth (signup/login/re-auth/recovery) | Tidak | Ya (GoTrue) |
| PostgREST + grant seperti production | Tidak | Ya |
| Auth Admin API (`deleteUser`) | Tidak | Ya |
| Storage/Realtime/Edge Functions | Tidak | Ya |
| Kecepatan/start | Detik, tanpa layanan | Puluhan detik–menit, beberapa kontainer |
| Resource | Ringan (WASM) | Berat (RAM/disk; umumnya butuh Docker/Colima) |
| Prasyarat | Node saja | Docker/kompatibel + Supabase CLI |

Kesimpulan: local stack **belum diperlukan** untuk tahap sekarang. Gunakan
PGlite + Vitest sampai proyek Supabase khusus pengujian tersedia atau ketika
perlu memvalidasi Auth/PostgREST/Auth Admin API secara integrasi. Docker tidak
diwajibkan; jika nanti dipakai, konsekuensinya konsumsi RAM/disk dan waktu
start, dan alternatifnya adalah PGlite (SQL/RLS) + proyek cloud test (Auth/
PostgREST) setelah disetujui.

## 5. Risiko/limitasi saat ini

- RLS PGlite memakai `auth.uid()` tiruan; belum membuktikan perilaku PostgREST.
- Reautentikasi bergantung pada klaim `auth_time`/`amr`; klaim sebenarnya harus
  diverifikasi di Supabase setelah kredensial tersedia.
- Runtime lokal menjalankan Functions asli lewat Wrangler, tetapi Supabase-nya
  mock (subset, tanpa verifikasi signature JWT); bukan bukti Auth/PostgREST/
  Auth Admin API produksi.
- Mock/`.dev.vars` hanya untuk lokal dan tidak ikut build produksi.
- Mock Auth tidak memverifikasi signature, tidak mengirim email konfirmasi,
  dan belum membuktikan perilaku GoTrue produksi.
- `.env.local` yang menunjuk mock dapat tertanam bila build dijalankan di mesin
  lokal; verifikasi environment sebelum build/deploy.
- Rate limiting aplikasi memakai sidecar Worker + Service Binding (lihat
  `docs/SECURITY.md` §12); Preview dan Production belum di-deploy/aktif. Binding
  Preview sudah disiapkan di repo, tetapi env Preview belum diisi. Endpoint GET
  histori/detail, `GET /api/ttd`, `/api/health`, dan `/api/admin/*` belum memakai
  limiter aplikasi; rekomendasi mitigasi belum diimplementasikan.
