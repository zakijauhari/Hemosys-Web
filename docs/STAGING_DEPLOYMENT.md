# SIRANI - Staging Deployment Provisioning (Stage 7.7.1)

Status: **panduan manual**. Belum ada Pages project, branch staging, atau
deployment yang dibuat. Jangan deploy/commit/push tanpa persetujuan eksplisit.
Nilai secret tidak boleh ditulis di dokumen ini.

## 1. Hasil audit deployment

| Aspek | Temuan | Status |
|---|---|---|
| Git repository | branch `master`, remote `origin` ada | Siap; belum ada branch `staging`/`main` |
| Build command | `npm run build` (typecheck + Vite build); `npm run build:staging` (mode staging) | Siap |
| Output directory | `dist` (`wrangler.jsonc` -> `pages_build_output_dir`) | Siap |
| Wrangler config | `name: hemosys`, `compatibility_date: 2026-05-03`; tanpa `main`, tanpa `ratelimits` | Sesuai Pages |
| Pages Functions | otomatis dari `functions/`; semua di bawah `/api/*` + catch-all JSON 404 | Siap |
| SPA fallback | Bawaan Cloudflare Pages (root `index.html`); tanpa `_redirects` karena catch-all `/* /index.html 200` ditolak (infinite loop) | Siap, teruji |
| Security headers | `dist/_headers` di-emit plugin Vite; CSP `connect-src` dari `VITE_SUPABASE_URL` | Siap |
| Env frontend | `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`/`VITE_SUPABASE_ANON_KEY`, `VITE_CSP_CONNECT_SRC` | Siap (nilai manual) |
| Env backend | `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` (secret), `TOKENHARBOR_*`, `RATE_LIMIT_ENFORCEMENT`, `ENVIRONMENT` | Siap (nilai manual) |
| Supabase staging | project `Hemosys-Staging` sudah ada | Jangan ganti ref/URL/key |

Catatan: `wrangler.jsonc` sengaja tanpa `ratelimits` (tidak didukung Pages pada
Wrangler 4.86.0) dan tanpa `main` (Pages, bukan Worker).

## 2. Model isolation (wajib)

Gunakan **dua Cloudflare Pages project** untuk memisahkan staging dan
production, dan **branch yang jelas**:

- Staging: project `hemosys-staging`.
  - Production branch: `staging`.
  - Preview branch: `*` (branch lain).
- Production (nanti): project terpisah (mis. `hemosys-prod`).
  - Production branch: `main` (atau `master` setelah stabil).

Alternatif lebih sederhana (bila dua branch belum siap): staging project pakai
production branch `master` sekarang, dan production project dibuat nanti dengan
branch `main`. Tetap **dua project** agar data/deployment tidak tercampur.

Jangan memakai satu Pages project untuk staging dan production.

## 3. Langkah manual untuk pemilik proyek

### 3.1 Branch Git (manual, jangan dijalankan otomatis)

Bila memilih model dua branch, buat branch `staging` dari `master`:

```bash
git checkout master
git pull --ff-only
git checkout -b staging
git push -u origin staging
```

Sesuaikan dengan kebijakan repo. Jangan force push/reset.

### 3.2 Membuat Pages project staging

1. Cloudflare Dashboard > Workers & Pages > Create > Pages > Connect to Git.
2. Pilih repository `origin`.
3. Project name: `hemosys-staging`.
4. Production branch: `staging` (atau `master` bila memakai alternatif).
5. Build settings:
   - Framework preset: **None** (atau Vite bila tersedia).
   - Build command: `npm run build`.
   - Build output directory: `dist`.
   - Root directory: `/` (repo root; `functions/` ikut ter-deploy).
6. Environment variables (lihat §3.3) untuk environment **Production**
   (dan ulangi untuk **Preview** bila perlu).
7. Simpan. Jangan deploy dulu sampai variabel terisi.

### 3.3 Environment variables (nama saja, nilai diisi manual di Dashboard)

Frontend (public, boleh masuk bundle):
- `VITE_SUPABASE_URL` = URL project `Hemosys-Staging`.
- `VITE_SUPABASE_PUBLISHABLE_KEY` (atau `VITE_SUPABASE_ANON_KEY`) = kunci publik.
- `VITE_CSP_CONNECT_SRC` = opsional (origin tambahan CSP).

Backend Functions (server-side):
- `SUPABASE_URL` = URL project `Hemosys-Staging` (sama dengan frontend).
- `SUPABASE_SERVICE_ROLE_KEY` = **secret**, hanya server (`secret` di Pages).
- `TOKENHARBOR_API_KEY` = **secret**, hanya bila AI diuji.
- `TOKENHARBOR_BASE_URL`, `TOKENHARBOR_MODEL`, `TOKENHARBOR_TIMEOUT_MS` =
  non-secret.
- `RATE_LIMIT_ENFORCEMENT` = **kosong** (fail-open). Jangan `required` sampai
  sidecar `sirani-rate-limiter` dan Service Binding `RATE_LIMIT_SERVICE` tersedia
  serta diverifikasi di staging.
- `ENVIRONMENT` = `staging` (bukan `production`).

Aturan:
- Jangan menaruh `SUPABASE_SERVICE_ROLE_KEY`/`TOKENHARBOR_API_KEY` pada variabel
  berprefix `VITE_`.
- Jangan menyalin nilai secret ke dokumen/commit/chat.
- `VITE_SUPABASE_URL` dan `SUPABASE_URL` harus menunjuk project staging yang
  sama.
- `VITE_CSP_CONNECT_SRC` tidak diperlukan bila `VITE_SUPABASE_URL` standar
  (`*.supabase.co`).

### 3.4 Build & runtime

- Node: set `NODE_VERSION` (mis. `22`) di Pages env bila ingin konsisten dengan
  lokal. Repo tidak memakai `engines`.
- Bindings: **belum ada** (tanpa KV/D1/DO; `ratelimits` tidak dipakai di config
  Pages). Service Binding `RATE_LIMIT_SERVICE` ke sidecar belum ditambahkan.
- `dist/_headers` harus ada pada hasil build (plugin `vite.config.ts`); jika
  tidak, cek plugin. SPA fallback memakai perilaku bawaan Pages (tidak perlu
  `_redirects`), asalkan `dist/index.html` ada dan tidak ada `dist/404.html`.

## 4. Prosedur deployment (via Git, manual)

1. Pastikan branch staging sudah berisi commit yang disetujui.
2. Pastikan env staging terisi di Pages (Produksi & Preview).
3. Picu deployment dengan push ke branch production staging (oleh pemilik):
   ```bash
   git push origin staging
   ```
   atau klik "Retry deployment" di Dashboard.
4. Tunggu build sukses; catat URL production alias
   (`https://hemosys-staging.pages.dev`) dan URL deployment.
5. Verifikasi (lihat §5). Jangan lanjut bila ada kegagalan.

## 5. Verifikasi URL staging

- `GET /api/health` -> 200 `{status:"ok",service:"sirani-api",time}`.
- `GET /` -> 200 HTML SIRANI.
- Deep-link 200: `/auth/callback`, `/reset-password`, `/consent`, `/privacy`,
  `/dashboard` (SPA fallback).
- `GET /api/tidak-ada` -> 404 JSON (Functions menang atas fallback).
- Aset statis 200: `/favicon.svg`, `/assets/*`, `/infographics/*`.
- Header: `Content-Security-Policy` `connect-src` memuat origin Supabase
  staging; `X-Content-Type-Options: nosniff`.
- Fungsi backend: `GET /api/account/age-band` tanpa token -> 401 (bukti
  Functions + Supabase env aktif).

## 6. Supabase Auth (manual, perlu persetujuan terpisah)

- Site URL dan Redirect URLs harus memuat URL staging yang **stabil**:
  `https://hemosys-staging.pages.dev/auth/callback` dan
  `/reset-password`. Jangan memakai URL preview acak
  (`https://<hash>.hemosys-staging.pages.dev`) karena berubah tiap deploy.
- Konfigurasi email/SMTP/template tetap manual; **jangan mengirim email** pada
  tahap ini tanpa persetujuan.
- Jangan mengubah schema/migration, data staging, atau ref project.

## 7. Rollback

- Cloudflare Dashboard > Pages > `hemosys-staging` > Deployments > pilih
  deployment stabil > Rollback.
- Jangan melakukan `supabase db reset` atau perubahan database.
- Bila build gagal karena env: perbaiki variabel lalu retry; jangan
  men-deploy ulang dari lokal tanpa persetujuan.

## 8. Risiko dan catatan

- URL preview Pages berubah-ubah; gunakan alias production project untuk
  redirect Auth.
- Tanpa `/api/health` database check, gangguan Supabase tidak terdeteksi dari
  health; verifikasi manual lewat login/API.
- Rate limiting production **belum aktif** (fail-open); jangan set `required`.
- Bila secret Functions belum terisi, endpoint backend akan gagal (500) saat
  `createAdminClient` dipanggil.
- Isolasi project/branch mencegah data staging bocor ke production.
- Deployment/commit/push hanya setelah persetujuan eksplisit.