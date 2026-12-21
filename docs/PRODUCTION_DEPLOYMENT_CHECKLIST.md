# SIRANI V2 — Production Operational Checklist

Target: `https://sirani.my.id` · Supabase `SIRANI-production` (`uwciwodqovcwqcfxpokw`) ·
repo `zakijauhari/Hemosys-Web` · branch pengembangan `feat/screening-v2-30q`.

Status saat checklist ini dibuat: **belum ada migrasi/deploy/push/merge**; Production
masih menjalankan build sebelum V2 dan DB Production berada di migrasi `0001`–`0013`.

## 1. Backup & recovery
Lihat `docs/BACKUP_RECOVERY.md` §4. Ringkas:
- [ ] Verifikasi backup terakhir di Supabase Dashboard (Database → Backups).
- [ ] Verifikasi status PITR (fitur berbayar; jangan diasumsikan).
- [ ] Ambil backup manual sebelum migrasi `0014` (atau pastikan backup otomatis terbaru).
- [ ] Uji restore ke proyek Supabase terpisah + verifikasi data/RLS/grant/RPC.
- [ ] Tetapkan RPO/RTO berdasarkan bukti (tanpa PITR: RPO s/d 24 jam; dengan PITR:
      sesuai jendela PITR).
- [ ] Simpan bukti drill di luar repo.

## 2. Rate limiting — sidecar + Service Binding (belum di-deploy)

Kondisi saat ini:
- Arsitektur: `functions/api/_lib/rate-limit.ts` memanggil sidecar Worker
  `sirani-rate-limiter` melalui Service Binding `RATE_LIMIT_SERVICE.fetch()`.
  Binding native `env.RATE_LIMIT_*`/`env.RATE_LIMIT` hanya fallback lokal/testing.
- Sidecar: `workers/sirani-rate-limiter/`, config
  `workers/sirani-rate-limiter/wrangler.jsonc`, tanpa route publik
  (`workers_dev: false`, `preview_urls: false`, tanpa `routes`). Enam binding
  Workers Rate Limiting dengan namespace ID unik:
  `auth` 30/60 (IP), `screening_submit` 10/60, `consent` 10/60, `ttd_write`
  30/60, `ai_explanation` 10/60, `deletion` **5/60** (semua user kecuali `auth`).
- Adapter meng-hash identifier dengan SHA-256 sebelum dikirim; sidecar hanya
  menerima `category` + `identifier_hash`. Respons divalidasi ketat: 429 untuk
  `success:false`; kegagalan/malformed → 503 di mode wajib, fail-open di mode
  opsional; tidak ada logging identifier/body.
- Endpoint berlimiter aplikasi: `POST /api/screenings/v2`,
  `POST /api/account/consent`, `PUT /api/ttd/schedule`, `POST/DELETE /api/ttd/logs`,
  `POST /api/screenings/:id/explanation`, `POST/DELETE /api/account/deletion-request`,
  dan endpoint `auth` (IP): consent GET/POST, age-band, deletion GET, role GET.
- Endpoint tanpa limiter aplikasi: `GET /api/screenings`, `GET /api/screenings/:id`,
  `GET /api/ttd`, `GET /api/health`, seluruh `/api/admin/*` (tetap `requireAdmin`/
  `requireSuperAdmin` + audit sebelum baca). Rekomendasi mitigasi ada di
  `docs/SECURITY.md` §12; belum diimplementasikan.
- **Production belum memakai sidecar/Service Binding ini**; rate limiting
  Production belum aktif. **Preview juga belum di-deploy/aktif**: `wrangler.jsonc`
  sudah menyiapkan `env.preview.services` (`RATE_LIMIT_SERVICE` →
  `sirani-rate-limiter`) dan `name: hemosys-web`, tetapi konfigurasi Cloudflare
  Preview belum diterapkan dan Preview belum memiliki env var/secret.
  `AI_EXPLANATION_ENABLED` tetap OFF.
- Preflight read-only namespace: hanya Worker `zakijauhr-portfolio` (0 binding);
  `sirani-rate-limiter` belum ada, jadi `730101`–`730106` belum dipakai. Verifikasi
  ulang sebelum deployment.

Langkah Preview (terpisah, **butuh persetujuan; belum dijalankan**):
1. Verifikasi ulang namespace ID (`730101`–`730106`) unik dalam akun Cloudflare.
2. Deploy Worker sidecar `sirani-rate-limiter` tanpa route publik; verifikasi tidak
   ada endpoint `workers.dev`/preview publik.
3. Konfigurasi repo sudah memasang **Service Binding** `RATE_LIMIT_SERVICE` →
   `sirani-rate-limiter` pada `env.preview.services` untuk project Pages
   `hemosys-web`; jangan menambahkan `services` top-level, `env.production.services`,
   atau `ratelimits` ke `wrangler.jsonc` Pages. Terapkan konfigurasi ini melalui
   deployment Preview setelah persetujuan.
4. Isi env Preview secara terpisah (saat ini kosong): `ENVIRONMENT=preview`,
   variabel Supabase/frontend Preview; jangan menyalin atau mengubah env Production.
   Set `RATE_LIMIT_ENFORCEMENT=required` hanya di Preview setelah binding tersedia;
   jangan set `ENVIRONMENT=production` untuk Preview.
5. Deploy Preview melalui mekanisme terpisah setelah persetujuan. Uji: request
   normal lolos; batas tercapai 429 tanpa mutasi; sidecar/binding gagal 503 tanpa
   mutasi; isolasi user/kategori; AI OFF deterministik tanpa request provider;
   log tidak memuat identitas/data kesehatan.
6. Untuk Production: lakukan deployment sidecar, Service Binding, dan perubahan
   env sebagai langkah terpisah setelah persetujuan. Jangan mengaktifkan
   `ENVIRONMENT=production` atau `RATE_LIMIT_ENFORCEMENT=required` sebelum sidecar
   terpasang dan terverifikasi. WAF/Managed Challenge dapat ditambahkan sebagai
   pelengkap, terutama untuk `/api/*` dan `/api/admin/*`.
7. Local: `npm run rate-limiter:dev` menjalankan simulasi binding lokal Wrangler;
   local rate limit tidak membuktikan perilaku Preview/Production.

## 3. Privacy notice & consent
Kondisi saat ini:
- Notice aktif: **`sirani-privacy-2026-12-draft`** (`active=true`, title "draft untuk
  peninjauan"). Bukan notice final; belum boleh dipakai untuk pengguna nyata.
- Purpose: `service` + `health_data` wajib; `ai_explanation` opsional (UI checkbox +
  toggle di halaman consent). Backend `getActiveNotice()` memilih notice `active`
  terbaru; `hasGrantedHealthConsent`/`hasGrantedAiExplanationConsent` mewajibkan
  `notice_version` = versi notice aktif.
- Halaman `/privacy` menampilkan `PRIVACY_NOTICE_VERSION` dari
  `src/features/privacy/constants.ts` (`sirani-privacy-2026-12-draft`) — harus
  diperbarui bersamaan saat menerbitkan notice final.

Langkah publikasi (butuh persetujuan pemilik + legal):
1. Finalisasi teks notice (termasuk pemrosesan AI/TokenHarbor, data yang dikirim,
   tujuan, hak penarikan, retensi, kontak) dan review legal/UU PDP.
2. Buat versi baru (mis. `sirani-privacy-2026-12`) — jangan hanya mengubah judul draft
   lama. Perbarui teks `src/pages/PrivacyPage.tsx` + `PRIVACY_NOTICE_VERSION`.
3. Terbitkan via migrasi aditif/SQL terkontrol: insert `consent_notices` versi baru
   (`active=true`, `effective_from=now()`), lalu nonaktifkan draft lama
   (`active=false`) — dilakukan dengan persetujuan, bukan otomatis dari repo.
4. Verifikasi: `getActiveNotice()` mengembalikan versi baru; consent lama (versi draft)
   tidak lagi dianggap memenuhi; pengguna diminta consent ulang.
5. `ai_explanation` tetap opsional; aktifkan AI hanya setelah notice final disetujui,
   purpose ditawarkan, dan env AI siap.
6. Jangan mengubah status draft → APPROVED tanpa persetujuan eksplisit.

## 4. Prasyarat migrasi `0014`
- [ ] Konfirmasi target `uwciwodqovcwqcfxpokw` (`SIRANI-production`) via temp copy
      ter-link; jangan pakai link staging.
- [ ] Verifikasi remote history `0001`–`0013`, `0014` satu-satunya pending.
- [ ] Backup/PITR terverifikasi (§1).
- [ ] Review migrasi: aditif (question_number 1..30, question_id nullable + unique
      partial index, contract_version v2, RPC `submit_screening_v2` SECURITY DEFINER
      `search_path=''`, EXECUTE hanya `service_role`, idempotensi `(user_id,
      client_request_id)`). `npm run check:db` lulus termasuk uji RPC V2.
- [ ] Terapkan `0014` (perlu persetujuan; `db push` ke Production).
- [ ] Verifikasi pasca: `migration list` (0014 applied), `submit_screening_v2` ada,
      `has_function_privilege('service_role', ..., 'execute') = true`, anon/authenticated
      tidak punya EXECUTE, RLS 14 tabel/27 policy tetap.
- [ ] Tidak ada data V1 yang perlu dipertahankan (0 sesi); tetap jangan destruktif.

## 5. Prasyarat deployment V2
Supabase:
- [ ] Migrasi `0014` diterapkan & terverifikasi.
- [ ] Auth Site URL `https://sirani.my.id`; Redirect URLs `/auth/callback`,
      `/reset-password` (+ localhost dev); SMTP terkonfigurasi.
- [ ] Notice final disetujui (§3) — minimal untuk pengguna nyata.

Cloudflare Pages (project `hemosys-web` / domain `sirani.my.id`):
- [ ] Production branch = `master`; build command `npm run build`; output `dist`;
      Functions dari `functions/`.
- [ ] Env Production (frontend): `VITE_SUPABASE_URL` (prod),
      `VITE_SUPABASE_PUBLISHABLE_KEY` (publishable prod), `VITE_PUBLIC_SITE_URL=https://sirani.my.id`.
- [ ] Env Production (backend, tanpa `VITE_`): `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`
      (secret), `ENVIRONMENT` (kosong sampai sidecar rate limiter siap), `RATE_LIMIT_ENFORCEMENT`
      (kosong/`optional`), `AI_EXPLANATION_ENABLED` (biarkan OFF; `TOKENHARBOR_*` saat
      siap). Secret tidak pernah prefix `VITE_`.
- [ ] Service Binding Production `RATE_LIMIT_SERVICE` → `sirani-rate-limiter` ditambahkan
      terpisah setelah persetujuan; jangan aktifkan mode wajib sebelum sidecar terverifikasi.
- [ ] Tidak ada `ratelimits` di `wrangler.jsonc`; tidak ada `_redirects` (SPA fallback
      native); `_headers`/CSP ter-emit saat build (connect-src = origin Supabase prod).
- [ ] Bundle frontend tidak memuat secret (`SUPABASE_SERVICE_ROLE_KEY`, JWT, dsb.).

Build & kode:
- [ ] `npm test` (392 tests), `npm run typecheck`, `npm run build`, `npm run check:db`
      lulus pada commit yang di-deploy.
- [ ] Commit V2 (`3e778cb` + perubahan docs) di-push/merge ke `master` sesuai persetujuan.

## 6. Smoke test pasca-deploy (akun uji)
1. `GET /` 200; CSP `connect-src` = `https://uwciwodqovcwqcfxpokw.supabase.co`;
   `GET /api/health` 200; `/api/tidak-ada` 404; `/api/account/role` unauth 401.
2. Registrasi → email konfirmasi mengarah ke `https://sirani.my.id/auth/callback` →
   login → consent `service` + `health_data` → halaman consent tercatat.
3. Isi 30 pertanyaan (7 kelompok) → submit → hasil V2 + narasi deterministik (AI OFF)
   → refresh halaman (hasil dipulihkan) → riwayat → detail (30 jawaban + hasil).
4. Submit ulang/retry dengan `client_request_id` sama → tidak duplikat.
5. Ganti akun di perangkat sama → draft/hasil akun sebelumnya tidak muncul.
6. Akun admin: `/admin` daftar, statistik, detail; akun siswi → `/admin` ditolak/redirect,
   endpoint admin 403.
7. Setelah notice final + consent `ai_explanation` + TokenHarbor + `AI_EXPLANATION_ENABLED=true`:
   uji narasi AI, fallback saat provider gagal/timeout, penolakan output tidak valid.
8. Pantau Cloudflare/Supabase logs; jangan log token/API key/data kesehatan.

## 7. Risiko terbuka
- Migrasi `0014` belum diterapkan; V2 belum di-deploy; branch belum di-merge ke `master`.
- Notice masih DRAFT; belum layak pengguna nyata.
- Backup/PITR belum terverifikasi.
- Rate limiting Preview dan Production belum aktif; sidecar/Service Binding belum
  di-deploy/diterapkan (konfigurasi Preview sudah disiapkan di repo), dan mode wajib
  akan 503 sampai sidecar tersedia serta terverifikasi.
- AI belum live-tested; `AI_EXPLANATION_ENABLED` OFF.
- Pemetaan klinis B/C tetap pending/nonaktif.
- Statistik Admin memuat seluruh baris di memori; pencarian daftar Admin client-side.
