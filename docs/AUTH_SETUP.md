# SIRANI - Kesiapan Auth & Email untuk Production (Stage 7.4)

Status: implementasi aplikasi selesai, **konfigurasi Supabase production belum
dilakukan** dan **belum diverifikasi**. Jangan mengklaim email production
berfungsi sebelum SMTP dan alur email nyata diuji.

Tidak ada perubahan pada konfigurasi Supabase staging/production dari repo ini.
Semua langkah di bawah harus dilakukan manual oleh pemilik proyek setelah
persetujuan eksplisit.

## 1. Alur yang dipakai aplikasi

| Alur | Path SIRANI | Mekanisme |
|---|---|---|
| Konfirmasi email signup | `/auth/callback` | Supabase implicit link (`detectSessionInUrl`) |
| Reset kata sandi | `/reset-password` | Supabase `resetPasswordForEmail` + `updateUser` |
| Login / logout | `/login`, tombol keluar | `signInWithPassword` / `signOut` |
| Redirect setelah login | path internal allowlist | `getSafeReturnPath` |

Redirect selalu same-origin dan path tetap; tidak ada input pengguna yang
menentukan tujuan. Aplikasi memakai **implicit flow** (default supabase-js).
Jika kelak beralih ke PKCE, `/auth/callback` harus menukar `code` lewat
`exchangeCodeForSession` (belum diimplementasikan).

## 2. Supabase Dashboard - Authentication

### 2.1 URL configuration

- **Site URL**: `https://sirani.my.id`
- **Redirect URLs** (allowlist; sesuaikan staging/development):
  - `https://sirani.my.id/auth/callback`
  - `https://sirani.my.id/reset-password`
  - `http://127.0.0.1:5173/auth/callback`
  - `http://127.0.0.1:5173/reset-password`

Penyebab tautan email mengarah ke `localhost:3000`: **Site URL** hosted project
masih default `http://localhost:3000`, dan/atau origin production belum ada di
**Redirect URLs**, sehingga `emailRedirectTo` diabaikan dan Supabase jatuh ke
Site URL. Perbaikan ada di **Dashboard (bukan kode)**. Aplikasi mengirim
`emailRedirectTo = ${VITE_PUBLIC_SITE_URL atau origin}/auth/callback`; set
`VITE_PUBLIC_SITE_URL=https://sirani.my.id` pada build Production (kosongkan di
dev agar memakai origin lokal).
  - `https://<domain-staging>/auth/callback`
  - `https://<domain-staging>/reset-password`
  - `http://127.0.0.1:5173/auth/callback`
  - `http://127.0.0.1:5173/reset-password`

Jangan memakai wildcard domain luas. Nilai di atas harus sama persis dengan
`window.location.origin` + path yang dikirim aplikasi. Agar tautan email tidak
404, deep-link dilayani SPA fallback bawaan Cloudflare Pages (`index.html`);
tidak perlu `_redirects`. Lihat `docs/DEPLOYMENT.md` §2.

### 2.2 Email provider

- Aktifkan **Email** provider untuk signup/login.
- Untuk production, aktifkan **Confirm email** agar akun baru terverifikasi.
- Konfigurasikan **SMTP production** (host, port, user, password, sender).
  Jangan memakai SMTP bawaan Supabase untuk production.
- Atur **SPF/DKIM** domain pengirim agar email tidak masuk spam.
- Periksa **rate limit** email Auth Supabase dan sesuai dengan kebutuhan.

### 2.3 Template email

- **Confirm signup**: gunakan `{{ .ConfirmationURL }}` sebagai tautan.
- **Reset password**: gunakan `{{ .ConfirmationURL }}` sebagai tautan.
- Pastikan template tidak memuat token/secret tambahan dan bahasa sesuai
  sasaran (remaja putri).
- Redirect tujuan mengikuti `emailRedirectTo`/`redirectTo` dari aplikasi.

### 2.4 Kebijakan kata sandi

- Minimal 8 karakter divalidasi di frontend (`validateResetPassword`,
  `validateRegister`).
- Jika Supabase Auth memakai kebijakan lebih ketat (mis. `weak_password`),
  error ditampilkan dengan pesan aman.
- Pertimbangkan "Leaked password protection" Supabase untuk production.

## 3. Environment

Backend Functions tidak perlu variabel baru untuk alur ini. Yang wajib benar:

- `SUPABASE_URL` (backend) dan `VITE_SUPABASE_URL` (frontend) menunjuk proyek
  yang sama.
- `VITE_SUPABASE_PUBLISHABLE_KEY` / `VITE_SUPABASE_ANON_KEY` adalah kunci
  publik, bukan service-role.
- Jangan menaruh service-role/TokenHarbor key di bundle frontend.

## 4. Checklist verifikasi manual (belum dilakukan)

1. Daftar akun baru → terima email konfirmasi → klik tautan → masuk ke
   `/auth/callback` → diarahkan ke `/consent`.
2. Klik tautan konfirmasi yang sudah dipakai/kedaluwarsa → pesan
   "Konfirmasi belum berhasil".
3. Lupa kata sandi → email recovery diterima → klik → `/reset-password` →
   simpan kata sandi baru → berhasil.
4. Klik tautan recovery kedaluwarsa → pesan "Tautan reset tidak berlaku".
5. Login dengan kata sandi baru; login dengan kata sandi lama gagal.
6. Logout, buka halaman protected → diarahkan ke login; setelah login kembali
   ke halaman tujuan.
7. Refresh halaman → sesi tetap; biarkan token kedaluwarsa → sesi diperbarui
   atau pengguna diarahkan ke login.
8. Pastikan tidak ada token di URL setelah callback sukses (hash dibersihkan
   supabase-js) dan tidak ada token di log.

## 5. Batasan

- Unit/component test memakai mock; tidak mengirim email nyata dan tidak
  memverifikasi GoTrue/SMTP production.
- Mock lokal tidak menyediakan endpoint konfirmasi/recovery.
- Pengiriman email, expiry tautan, deliverability, dan rate limit Auth hanya
  dapat diverifikasi pada proyek Supabase nyata.
- Role admin/super-admin tidak memiliki UI klien; otorisasi tetap server-side
  (`requireAdmin`/`requireSuperAdmin`) dan tidak diubah pada tahap ini.