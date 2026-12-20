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

## 2. Rate limiting — rekomendasi konkret
Kondisi saat ini:
- Adapter `functions/api/_lib/rate-limit.ts` memakai Cloudflare Rate Limiting binding
  (`env.RATE_LIMIT_*` / fallback `env.RATE_LIMIT`). Binding ini **tidak dapat
  dideklarasikan di config Pages** (`wrangler.jsonc` Pages menolak `ratelimits`).
- Endpoint berlimiter aplikasi: `POST /api/screenings/v2`, `POST /api/account/consent`,
  `PUT /api/ttd/schedule`, `POST/DELETE /api/ttd/logs`,
  `POST /api/screenings/:id/explanation`, `POST/DELETE /api/account/deletion-request`,
  dan endpoint `auth` (IP): consent GET/POST, age-band, deletion GET, role GET.
- Endpoint tanpa limiter aplikasi: `GET /api/screenings`, `GET /api/screenings/:id`,
  `GET /api/ttd`, `GET /api/health`, seluruh `/api/admin/*` (sudah `requireAdmin`).
- Perilaku: mode opsional (default) fail-open; bila `RATE_LIMIT_ENFORCEMENT=required`
  **atau** `ENVIRONMENT=production` tanpa binding → **503 fail-closed** pada endpoint
  berlimiter. Batas tercapai → 429.

Rekomendasi (untuk Cloudflare Pages saat ini):
1. **Jangan menambah `ratelimits` ke `wrangler.jsonc`** (tidak didukung Pages).
2. Gunakan **Cloudflare WAF Rate Limiting Rules** (dashboard, zone `sirani.my.id`)
   untuk melindungi `/api/*` — cek ketersediaan fitur sesuai paket akun:
   - Rule per-IP: `POST /api/screenings/v2` (mis. 10 req/menit/IP),
     `POST /api/account/consent` (10/menit/IP),
     `POST /api/screenings/*/explanation` (10/menit/IP),
     `PUT/POST/DELETE /api/ttd/*` (30/menit/IP),
     `POST/DELETE /api/account/deletion-request` (5/5 menit/IP).
   - Rule/Managed Challenge untuk `/api/admin/*` (tambahan di atas `requireAdmin`).
   - Login/registrasi ditangani Supabase Auth → atur rate limit Auth di Supabase.
3. **Sebelum WAF aktif**, pertahankan `ENVIRONMENT` kosong dan
   `RATE_LIMIT_ENFORCEMENT=optional` (atau kosong) agar tidak terjadi 503 massal.
4. Setelah WAF/limiter terbukti berjalan, putuskan apakah aplikasi perlu limiter
   per-user (KV/DO adapter baru) atau cukup WAF. **Aktifkan mode wajib
   (`RATE_LIMIT_ENFORCEMENT=required` / `ENVIRONMENT=production`) hanya setelah
   mekanisme limiter tersedia dan diuji** — ingat mode wajib saat ini akan 503
   karena binding aplikasi belum ada di Pages.
5. Bila suatu saat butuh binding native (`env.RATE_LIMIT_*`), pindahkan API ke
   Cloudflare Worker (dengan `main`) — perubahan arsitektur terpisah.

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
      (secret), `ENVIRONMENT` (kosong sampai rate limit siap), `RATE_LIMIT_ENFORCEMENT`
      (kosong/`optional`), `AI_EXPLANATION_ENABLED` (biarkan OFF; `TOKENHARBOR_*` saat
      siap). Secret tidak pernah prefix `VITE_`.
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
- Rate limiting Production belum tersedia; mode wajib akan 503.
- AI belum live-tested; `AI_EXPLANATION_ENABLED` OFF.
- Pemetaan klinis B/C tetap pending/nonaktif.
- Statistik Admin memuat seluruh baris di memori; pencarian daftar Admin client-side.
