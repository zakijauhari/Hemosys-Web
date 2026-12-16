# SIRANI - Operational Runbook (Stage 7.5)

Status: draft. Tidak ada monitoring/on-call production aktif. Gunakan dokumen ini
sebagai panduan manual sampai konfigurasi provider dan PIC ditetapkan.

## 1. Menjalankan aplikasi (lokal)

```bash
npm install
npm run dev            # frontend Vite :5173 (proxy /api ke :8788)
npm run dev:pages      # Pages Functions lokal
npm run check:db       # migrasi + RLS di PGlite
npm run test:runtime   # Wrangler Pages dev + mock Supabase
```

Build:

```bash
npm run typecheck
npm run build          # menghasilkan dist/ + dist/_headers
npm run test:runtime   # memakai dist; build dulu
```

## 2. Memeriksa status layanan

- **Liveness API**: `GET /api/health` → `{status:"ok",service:"sirani-api",time}`
  (tanpa DB/Auth/secret). Contoh: `curl -sS https://<domain>/api/health`.
- **Cloudflare Pages**: Dashboard > project > Deployments (status build,
  logs Functions), Analytics (request/error).
- **Supabase**: Dashboard > Logs/Reports (Auth, API, database), status provider.
- **Frontend**: buka halaman utama dan `/login`; cek console browser.
- Jangan menganggap `/api/health` sebagai bukti database/Auth sehat.

### Monitoring `/api/health`

- URL: `https://<domain>/api/health`.
- Yang diperiksa: **liveness** API Functions (HTTP 200 + JSON
  `{status,service,time}`). Tidak memeriksa database, Auth, AI, atau isi data.
- Gunakan interval wajar (mis. 60 detik) dan alert bila status non-200/timeout.
- Monitoring ini **belum dikonfigurasi**; tidak ada layanan berbayar yang
  ditambahkan. Jangan menambahkan tanpa persetujuan.

Membedakan sumber gangguan:

| Gejala | Kemungkinan sumber | Cek |
|---|---|---|
| `/` gagal/blank, `/api/health` 200 | Frontend/build/routing | Build logs, SPA fallback bawaan, CSP console |
| `/api/health` non-200/timeout | API Functions/deploy | Cloudflare Functions logs/status |
| Health 200 tetapi login/data gagal | Supabase Auth/database | Supabase Dashboard/Logs, JWT, env |
| Data tampil tetapi penjelasan AI gagal | TokenHarbor/AI (fallback aktif) | Log `ai_explanation`, env TokenHarbor |
| Deep-link 404 | SPA fallback | Tidak ada `404.html` root; `index.html` ada di `dist/` |

Log aplikasi berbentuk JSON `{event,timestamp,...}`. Hanya metadata operasional;
tidak boleh memuat token, email, jawaban, Hb, prompt, atau data kesehatan.
Event 5xx dicatat sebagai `api_error` dengan `status`/`errorType` saja.

## 3. Kegagalan deployment (Cloudflare Pages)

1. Buka log build/deploy di Dashboard; cari error `typecheck`/`build`/env.
2. Pastikan environment variables production terpasang (`VITE_SUPABASE_*`,
   `SUPABASE_*`, `TOKENHARBOR_*` bila dipakai) dan bukan secret di repo.
3. Pastikan `dist/_headers` ter-emit (plugin Vite) dan konfigurasi
   `wrangler.jsonc` valid. Jangan menambahkan `ratelimits` ke config Pages.
4. **SPA fallback**: tidak ada `_redirects`. Pastikan `dist/index.html` ada dan
   tidak ada `dist/404.html` (file itu mematikan fallback bawaan). Deep-link
   (`/login`, `/reset-password`, `/auth/callback`, `/consent`, `/privacy`,
   `/dashboard`) harus 200; `/api/*` tetap ditangani Functions (404 JSON) dan
   `/assets/*` tetap statis. Lihat `docs/DEPLOYMENT.md` §2.
5. Rollback: gunakan "Rollback" ke deployment sebelumnya di Dashboard. Jangan
   menjalankan `supabase db reset` pada proyek remote.

## 4. Memeriksa koneksi Supabase

1. Verifikasi nama env di Cloudflare (bukan nilainya di repo): `SUPABASE_URL`,
   `SUPABASE_SERVICE_ROLE_KEY` (secret), `VITE_SUPABASE_URL`,
   `VITE_SUPABASE_PUBLISHABLE_KEY`/anon.
2. Cek Dashboard Supabase untuk status/kuota; cek log Auth/API.
3. Uji endpoint terautentikasi terkontrol (mis. `GET /api/account/age-band`
   dengan token uji) — bukan mengekspos service key.
4. Jangan mencetak service-role key/token ke log, tiket, atau chat.

## 5. Kegagalan email (konfirmasi/reset)

1. Cek Supabase Auth logs untuk error pengiriman/rate limit.
2. Cek konfigurasi SMTP, sender, SPF/DKIM, dan template.
3. Pastikan **Site URL** dan **Redirect URLs** memuat `/auth/callback` dan
   `/reset-password` (lihat `docs/AUTH_SETUP.md`).
4. Pengguna mendapat pesan aman; jangan menyatakan email terkirim tanpa bukti.
5. Bila tautan kedaluwarsa, pengguna dapat meminta ulang dari
   `/forgot-password`.

## 6. Kegagalan AI

1. AI opsional dan default nonaktif; penjelasan deterministik harus tetap
   tampil.
2. Cek env `TOKENHARBOR_*`, privacy gate, dan log `ai_explanation` (status,
   model, durasi, finish reason — tanpa prompt/data kesehatan).
3. Jangan mengaktifkan AI untuk data kesehatan nyata tanpa persetujuan.
4. Bila provider pulih, verifikasi fallback tidak mengubah hasil rule engine.

## 7. Backup dan recovery

Ikuti `docs/BACKUP_RECOVERY.md`. Ringkas: konfirmasi backup/PITR di Dashboard,
buat backup manual terenkripsi bila perlu, uji restore ke proyek terpisah,
dan re-apply penghapusan akun `completed` setelah restore. Jangan restore ke
production/staging tanpa persetujuan.

## 8. Insiden keamanan

Ikuti `docs/INCIDENT_RESPONSE.md`. Langkah awal: hentikan penyebaran, jangan
hapus bukti, rotasi secret bila relevan, catat kronologi, dan eskalasi ke
pemilik sistem + privasi/hukum. Untuk service-role leak, anggap S1.

## 9. Rutinitas operasional yang disarankan

- Harian: cek `/api/health`, error build/deploy, error Supabase Auth/API.
- Mingguan: tinjau log 5xx (`api_error`), kegagalan AI, dan ruang penyimpanan.
- Bulanan: tinjau akses admin/audit, status backup, dan dependensi.
- Sebelum rilis: jalankan typecheck, test, check:db, build, test:runtime.

## 10. Keterbatasan

- Belum ada alert otomatis, uptime monitoring, atau on-call.
- `/api/health` bukan readiness check database/Auth.
- Backup/PITR dan restore belum diverifikasi.
- SPA fallback production dan konfigurasi email masih manual.
- Kontak PIC dan SLA belum ditetapkan.