# SIRANI - Deployment & Cloudflare Pages (Stage 7.6)

Status: konfigurasi teknis siap di repo; **belum ada deployment**. Jangan
mengklaim production aktif sampai build, env, Supabase, dan rate limiting
diverifikasi.

## 1. Build dan output

- Build command: `npm run build` (typecheck + Vite build).
- Output: `dist/` (lihat `wrangler.jsonc` -> `pages_build_output_dir`).
- `dist/_headers` di-emit oleh plugin Vite (`vite.config.ts`) dengan origin
  Supabase dari `VITE_SUPABASE_URL` (custom domain didukung).
- Tidak ada `_redirects`: SPA fallback memakai perilaku bawaan Cloudflare Pages
  (lihat §2).
- Jangan menambahkan `ratelimits` ke `wrangler.jsonc` (tidak didukung Pages).
- Isolasi: gunakan **dua Pages project** terpisah (staging vs production) dan
  branch yang jelas. Prosedur provisioning staging ada di
  `docs/STAGING_DEPLOYMENT.md`.

## 2. SPA fallback dan deep-link

**Tidak ada `_redirects`.** Cloudflare Pages sudah punya SPA fallback bawaan:
bila sebuah path tidak cocok dengan aset statis maupun `404.html` root, Pages
melayani `index.html` root (200) dan React Router menangani rute di klien.

- Deep-link (`/login`, `/auth/callback`, `/reset-password`, `/consent`,
  `/privacy`, `/dashboard`, dsb.) dilayani `index.html`.
- `/api/*` tetap ditangani **Pages Functions**, termasuk catch-all
  `functions/api/[[path]].ts` yang mengembalikan 404 JSON — API tidak pernah
  jatuh ke `index.html`.
- `/assets/*`, `/infographics/*`, `/favicon.svg` tetap dilayani statis.
- Jangan menambahkan `/* /index.html 200` ke `_redirects`: Cloudflare menolaknya
  sebagai *infinite loop* (source `/*` juga mencocokkan `/index.html`), sehingga
  aturan itu tidak valid dan tidak berpengaruh.
- Jangan membuat `404.html` di root build output: file itu mematikan SPA
  fallback bawaan.

Diverifikasi otomatis oleh `tests/unit/pages-routing.test.ts` dan
`scripts/runtime-check.mjs` (via `wrangler pages dev dist`).

## 3. Environment (nama saja, tanpa nilai)

| Variabel | Lokasi | Local | Staging | Production |
|---|---|---|---|---|
| `VITE_SUPABASE_URL` | frontend bundle | `.env.local` | `.env.staging.local` | Pages env |
| `VITE_SUPABASE_PUBLISHABLE_KEY` / `VITE_SUPABASE_ANON_KEY` | frontend bundle | `.env.local` | `.env.staging.local` | Pages env |
| `VITE_CSP_CONNECT_SRC` | build (opsional) | opsional | opsional | opsional |
| `SUPABASE_URL` | Functions | `.dev.vars` | `.dev.vars` | Pages secret/env |
| `SUPABASE_SERVICE_ROLE_KEY` | Functions **secret** | `.dev.vars` | `.dev.vars` | Pages secret |
| `TOKENHARBOR_API_KEY` | Functions **secret** | `.dev.vars` | `.dev.vars` | Pages secret |
| `TOKENHARBOR_BASE_URL`/`MODEL`/`TIMEOUT_MS` | Functions | `.dev.vars` | `.dev.vars` | Pages env |
| `RATE_LIMIT_ENFORCEMENT` | Functions | kosong | kosong | **jangan `required`** sampai limiter ada |
| `ENVIRONMENT` | Functions | kosong | kosong | jangan `production` sampai limiter ada |

Aturan:

- Hanya `VITE_*` yang boleh masuk bundle frontend; nilainya harus publik.
- `SUPABASE_SERVICE_ROLE_KEY`, `TOKENHARBOR_API_KEY`, dan kredensial SMTP
  **tidak boleh** berprefix `VITE_`.
- `src/lib/supabase/config.ts` menolak kunci `sb_secret_`/service-role di
  frontend.
- Jangan menyalin nilai secret ke laporan/commit/chat.
- CSP `connect-src` mengikuti `VITE_SUPABASE_URL`; origin tambahan lewat
  `VITE_CSP_CONNECT_SRC`.

## 4. Supabase Auth checklist

Ikuti `docs/AUTH_SETUP.md`: Site URL, Redirect URLs (`/auth/callback`,
`/reset-password`), konfirmasi email, recovery, SMTP production, template,
password policy, dan rate limit Auth. Jangan mengubah Dashboard tanpa
persetujuan.

## 5. Deployment (prosedur, belum dijalankan)

1. Pastikan seluruh test lulus (lihat §6).
2. Konfirmasi env (staging/production) dan secret terpasang di Pages.
3. Konfirmasi Supabase Auth/SMTP/redirect URL.
4. Deploy dari Git melalui Cloudflare Pages (jangan `wrangler pages deploy`
   manual tanpa persetujuan). Untuk staging, ikuti
   `docs/STAGING_DEPLOYMENT.md`.
5. Verifikasi: `/`, `/api/health`, `/login`, `/privacy`, deep-link
   `/reset-password` dan `/auth/callback`, serta 404 JSON `/api/tidak-ada`.
6. Rollback bila perlu melalui menu Deployments (bukan reset database).
7. Jalankan checklist verifikasi staging di `docs/STAGING_VERIFICATION.md`
   (auth, routing, screening, deletion, AI) dan catat buktinya.

## 6. Verifikasi sebelum deploy

```bash
npm run typecheck
npm test
npm run check:db
npm run build
npm run test:runtime
```

Build lokal harus menghasilkan `dist/_headers`. SPA fallback tidak butuh file
`_redirects` (bawaan Pages). Uji CSP di browser setelah deploy (login, gambar
edukasi, callback auth).

## 7. Rate limiting

Arsitektur: Pages Functions → Service Binding `RATE_LIMIT_SERVICE` → sidecar Worker
`sirani-rate-limiter` → Workers Rate Limiting bindings. Root `wrangler.jsonc` Pages
memakai `name: hemosys-web`, tetap tanpa `ratelimits`, dan hanya memasang
`env.preview.services` (`RATE_LIMIT_SERVICE` → `sirani-rate-limiter`); tidak ada
`services` top-level atau `env.production.services`. Binding sidecar ada di
`workers/sirani-rate-limiter/wrangler.jsonc` (tanpa route publik). Local:
`npm run rate-limiter:dev`. Sidecar/Service Binding **belum di-deploy/diterapkan**
ke Preview atau Production; Preview juga belum memiliki env var/secret. **Jangan**
menyalakan `RATE_LIMIT_ENFORCEMENT=required`/`ENVIRONMENT=production` sebelum
sidecar, binding, dan verifikasi tersedia. Rekomendasi dan langkah Preview ada di
`docs/SECURITY.md` §12, `docs/PENDING_DECISIONS.md`, dan
`docs/PRODUCTION_DEPLOYMENT_CHECKLIST.md`.

## 8. Batasan

- Deployment, Supabase Dashboard, dan monitoring berbayar tidak diubah pada
  tahap ini.
- Uptime monitoring belum aktif; `/api/health` hanya liveness.
- Backup/PITR belum diverifikasi.