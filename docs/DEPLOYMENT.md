# SIRANI - Deployment & Cloudflare Pages (Stage 7.6)

Status: konfigurasi teknis siap di repo; **belum ada deployment**. Jangan
mengklaim production aktif sampai build, env, Supabase, dan rate limiting
diverifikasi.

## 1. Build dan output

- Build command: `npm run build` (typecheck + Vite build).
- Output: `dist/` (lihat `wrangler.jsonc` -> `pages_build_output_dir`).
- `dist/_headers` di-emit oleh plugin Vite (`vite.config.ts`) dengan origin
  Supabase dari `VITE_SUPABASE_URL` (custom domain didukung).
- `dist/_redirects` disalin dari `public/_redirects`.
- Jangan menambahkan `ratelimits` ke `wrangler.jsonc` (tidak didukung Pages).
- Isolasi: gunakan **dua Pages project** terpisah (staging vs production) dan
  branch yang jelas. Prosedur provisioning staging ada di
  `docs/STAGING_DEPLOYMENT.md`.

## 2. SPA fallback dan deep-link

`public/_redirects` berisi:

```text
/*    /index.html   200
```

Artinya:

- Deep-link React Router (`/auth/callback`, `/reset-password`, `/consent`,
  `/privacy`, `/dashboard`, dsb.) dilayani `index.html`.
- Cloudflare Pages memproses **Functions** dan **aset statis** sebelum aturan
  fallback, sehingga `/api/*` tetap ditangani Functions (termasuk 404 JSON)
  dan `/assets/*`, `/infographics/*`, `/favicon.svg` tetap statis.
- Tanpa fallback ini, deep-link auth (reset/konfirmasi) berisiko 404.

Diverifikasi otomatis oleh `tests/unit/pages-routing.test.ts` dan
`scripts/runtime-check.mjs`.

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

Build lokal juga harus menghasilkan `dist/_headers` dan `dist/_redirects`.
Uji CSP di browser setelah deploy (login, gambar edukasi, callback auth).

## 7. Rate limiting

Native binding tidak kompatibel dengan Pages (Wrangler 4.86.0). Mode
fail-safe Stage 7.3 dipertahankan. **Jangan** menyalakan
`RATE_LIMIT_ENFORCEMENT=required`/`ENVIRONMENT=production` sebelum mekanisme
limiter production terpasang dan diverifikasi. Rekomendasi ada di
`docs/SECURITY.md` §12 dan `docs/PENDING_DECISIONS.md`.

## 8. Batasan

- Deployment, Supabase Dashboard, dan monitoring berbayar tidak diubah pada
  tahap ini.
- Uptime monitoring belum aktif; `/api/health` hanya liveness.
- Backup/PITR belum diverifikasi.