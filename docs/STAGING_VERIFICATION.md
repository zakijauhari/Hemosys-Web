# SIRANI - Staging End-to-End Verification Plan (Stage 7.7)

Status: **rencana + hasil lokal**. Verifikasi integrasi staging nyata
**BELUM DILAKUKAN** karena belum ada deployment staging Cloudflare dan tidak ada
akses aman ke proyek Supabase staging / email. Jangan menandai staging PASS
sebelum semua langkah dijalankan dan bukti dicatat.

## 0. Ringkasan lingkungan

| Lingkungan | Digunakan untuk | Status |
|---|---|---|
| Unit/component (Vitest) | Logika, validasi, komponen | Aktif (lihat laporan) |
| Local runtime (Wrangler + mock Supabase) | Routing Pages, API, header | Aktif |
| Local integration (Vite + Supabase staging) | Manual, akun sintetis | Belum dijalankan |
| Staging Cloudflare (Pages + Functions) | E2E nyata | **Belum tersedia** |
| Production | - | Belum |

Akun test lokal mock: `uji-a@contoh.test` s/d `uji-d@contoh.test`
(password dummy lokal; hanya mock, bukan kredensial nyata). **Akun sintetis
staging belum terdokumentasi di repo** dan harus disediakan pemilik tanpa
menyimpan password di repo.

## 1. Prasyarat (diblokir sampai tersedia)

1. Proyek Supabase staging terkonfirmasi (Site URL + Redirect URLs).
2. Deployment staging Cloudflare Pages (jangan deploy otomatis; perlu
   persetujuan).
3. Akun sintetis staging: pengguna biasa (2), admin, super_admin.
4. Persetujuan prosedur email (SMTP test / inbox uji). Tanpa ini, alur email
   berstatus BLOCKED.
5. Persetujuan tindakan destruktif untuk penghapusan akun sintetis.

Bukti tidak boleh memuat token, service-role key, password, email pribadi, Hb,
atau jawaban kesehatan. Gunakan ID/agregat.

## 2. Auth integration (STAG-AUTH)

| ID | Langkah | Harapan | Status |
|---|---|---|---|
| STAG-AUTH-01 | Registrasi akun sintetis baru | Akun terbuat, instruksi konfirmasi tampil | BLOCKED (email/akun) |
| STAG-AUTH-02 | Buka tautan konfirmasi | `detectSessionInUrl` sukses -> `/auth/callback` -> `/consent` | BLOCKED |
| STAG-AUTH-03 | Login salah lalu benar | Pesan aman; sesi terbentuk | BLOCKED |
| STAG-AUTH-04 | Logout | Sesi berakhir, halaman protected -> login | BLOCKED |
| STAG-AUTH-05 | Reload + tunggu refresh | Sesi bertahan/diperbarui tanpa flash | BLOCKED |
| STAG-AUTH-06 | Forgot password | Email recovery terkirim, pesan generik | BLOCKED |
| STAG-AUTH-07 | Buka tautan recovery -> `/reset-password` | Form muncul (sesi recovery) | BLOCKED |
| STAG-AUTH-08 | Simpan kata sandi baru | Berhasil; login kata sandi baru; lama gagal | BLOCKED |
| STAG-AUTH-09 | Callback/tautan kedaluwarsa | Pesan aman, bukan stack trace | BLOCKED |
| STAG-AUTH-10 | Protected route tanpa sesi | Redirect ke `/login` | BLOCKED (lihat lokal) |
| STAG-AUTH-11 | Role admin/super_admin | Endpoint admin sesuai role; non-admin 403 | BLOCKED |

Bukti lokal (mock) untuk AUTH-10/11 ada di `tests/unit/auth-routing.test.tsx`,
`tests/unit/password-reset.test.tsx`, `tests/unit/authorize.test.ts`.

## 3. Cloudflare Pages routing (STAG-ROUTE)

Diverifikasi **lokal** via `wrangler pages dev dist` (SPA fallback bawaan
Cloudflare Pages, tanpa `_redirects`):

| ID | Langkah | Harapan | Status |
|---|---|---|---|
| STAG-ROUTE-01 | GET `/auth/callback` | 200 `text/html` (index.html) | Local PASS |
| STAG-ROUTE-02 | GET `/reset-password` | 200 `text/html` | Local PASS |
| STAG-ROUTE-03 | GET `/consent` | 200 `text/html` | Local PASS |
| STAG-ROUTE-04 | GET `/privacy` | 200 `text/html` | Local PASS |
| STAG-ROUTE-05 | GET `/dashboard` | 200 `text/html` | Local PASS |
| STAG-ROUTE-06 | GET `/api/tidak-ada` | JSON 404 (Functions menang) | Local PASS |
| STAG-ROUTE-07 | GET `/favicon.svg`, `/assets/*` | 200 statis | Local PASS |
| STAG-ROUTE-08 | Ulangi di deployment staging | Sama seperti lokal | BLOCKED |

## 4. Screening integration (STAG-SCR)

| ID | Langkah | Harapan | Status |
|---|---|---|---|
| STAG-SCR-01 | Submit 20 jawaban sintetis | 201 + sesi `submitted` | BLOCKED (staging) |
| STAG-SCR-02 | Bandingkan hasil tersimpan vs rule engine | Identik | BLOCKED |
| STAG-SCR-03 | Riwayat + detail milik sendiri | 200, jawaban + hasil | BLOCKED |
| STAG-SCR-04 | Submit ulang `client_request_id` sama | Idempotent, tanpa duplikasi | BLOCKED |
| STAG-SCR-05 | Akses detail milik pengguna lain | 404 | BLOCKED |
| STAG-SCR-06 | Body/metadata palsu dari klien | 400 | BLOCKED |
| STAG-SCR-07 | Tanpa consent `health_data` | 403 consent_required | BLOCKED |
| STAG-SCR-08 | Tanpa token | 401 | BLOCKED |

Bukti lokal/mock: `scripts/runtime-check.mjs` (submission, idempotency,
ownership, error) dan `tests/unit/screening-*.test.ts`.

## 5. Account deletion integration (STAG-DEL) - DESTRUKTIF

Wajib akun sintetis **baru**; butuh persetujuan eksplisit sebelum eksekusi.
Jangan menyentuh akun staging yang sudah ada.

| ID | Langkah | Harapan | Status |
|---|---|---|---|
| STAG-DEL-01 | Ajukan tanpa reauth segar | 403 | BLOCKED (butuh akun+approval) |
| STAG-DEL-02 | Ajukan tanpa frasa `HAPUS AKUN` | 400 | BLOCKED |
| STAG-DEL-03 | Ajukan valid | 202 `pending` + audit | BLOCKED |
| STAG-DEL-04 | Ajukan duplikat pending | 409 | BLOCKED |
| STAG-DEL-05 | Admin biasa approve | 403 | BLOCKED |
| STAG-DEL-06 | Super_admin approve | `auth.users` terhapus + `completed` | BLOCKED |
| STAG-DEL-07 | Verifikasi cascade | profiles/roles/age_band/consent/sesi/jawaban/hasil/penjelasan/TTD hilang | BLOCKED |
| STAG-DEL-08 | Verifikasi SET NULL | `admin_audit_logs.admin_user_id` dan `account_deletion_requests.user_id` null; baris tetap | BLOCKED |
| STAG-DEL-09 | Idempotent/reconcile | no-op tanpa error | BLOCKED |

Catatan: cascade/set-null **belum diuji end-to-end di Postgres nyata**
(temuan Stage 7.5). Risiko: bukti consent ikut terhapus (cascade) - kebijakan
retensi belum diputuskan; jangan ubah kebijakan pada tahap ini.

## 6. AI integration (STAG-AI) - data sintetis saja

AI default nonaktif. Uji hanya bila diaktifkan untuk lingkungan uji **tanpa
data peserta nyata**.

| ID | Langkah | Harapan | Status |
|---|---|---|---|
| STAG-AI-01 | Privacy gate default | `privacy_blocked`, fallback deterministik | Local PASS (unit) |
| STAG-AI-02 | Payload minimization | Hanya findings/hbStatus/followUp/ageBand | Local PASS (unit) |
| STAG-AI-03 | Provider error/timeout | Fallback deterministik, sesi tetap tampil | Local PASS (unit) |
| STAG-AI-04 | Output tidak aman/diagnosis | Ditolak validator semantik | Local PASS (unit) |
| STAG-AI-05 | AI menjelaskan, tidak mengubah hasil | Result rule engine tidak berubah | Local PASS (unit) |
| STAG-AI-06 | Log tanpa prompt/PII/health | Log hanya metadata (`ai_explanation`) | Local PASS (unit) |
| STAG-AI-07 | Provider nyata di staging | Sesuai kontrak, tanpa data nyata | BLOCKED (nonaktif) |

## 7. Cara mengeksekusi verifikasi staging (setelah prasyarat)

1. Siapkan akun sintetis + approval email/destruktif.
2. Jalankan build: `npm run build`; deploy staging lewat Git/Pages (bukan
   otomatis dari tahap ini).
3. Untuk tiap ID: catat langkah, hasil aktual, bukti (status/potongan aman),
   dan PASS/FAIL/BLOCKED.
4. Untuk STAG-DEL: pastikan seluruh data uji siap sebelum approve; hentikan
   bila butuh persetujuan tambahan.
5. Jangan menyalin token/secret/PII ke laporan.

## 8. Batasan

- Tidak ada deployment staging Cloudflare dan tidak ada akses aman ke Supabase
  staging/email dari tahap ini.
- Semua tanda "Local PASS" berasal dari unit/local runtime (mock), **bukan**
  bukti staging nyata.
- Jangan mengklaim tes nyata berhasil jika hanya memakai mock.