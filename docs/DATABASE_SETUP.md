# Database HEMOSYS — Setup dan Verifikasi

**Status:** draft Tahap 3 + age band/account deletion + submit atomik
(migrasi 0007). Migrasi **belum dijalankan** ke proyek Supabase Cloud.

## 1. File

```text
supabase/
  migrations/
    20261214090001_initial_schema.sql   tabel, constraint, index, trigger
    20261214090002_rls_policies.sql     RLS, helper role, grant awal
    20261214090003_seed_demo_content.sql seed konten draft (bukan materi final)
    20261214090004_hardening_p0.sql     admin server-only, audit allowlist,
                                        consent notices, trigger profil aman
    20261214090005_age_band_and_deletion.sql
                                        age band + permintaan hapus akun
    20261214090006_screening_submission.sql
                                        submit atomik + idempotensi
    20261214090007_expose_screening_rpc.sql
                                        wrapper public.submit_screening (service_role)
    20261214090008_service_role_table_grants.sql
                                        grant least-privilege service_role
  tests/
    rls_checks.sql                      skenario uji akses pengguna/admin
functions/api/account/
  _lib/auth.ts                          requireUser + cek auth_time/amr
  _lib/validation.ts                    age_band, reason_code, JSON body
  age-band.ts                           GET/PUT /api/account/age-band
  deletion-request.ts                   GET/POST/DELETE /api/account/deletion-request
functions/api/admin/
  _lib/authorize.ts                     verifikasi JWT + role (service role)
  _lib/audit.ts                         allowlist metadata + tulis audit
  _lib/guard.ts                         middleware bersama, fail closed
  _lib/deletion.ts                      transisi status + eksekusi idempotent
  respondents.ts                        GET /api/admin/respondents
  screenings/[id].ts                    GET /api/admin/screenings/:id
  deletion-requests/index.ts            GET /api/admin/deletion-requests
  deletion-requests/[id].ts             POST approve/reject/reconcile (super_admin)
scripts/
  check-rls.mjs                         uji migrasi + RLS lokal (PGlite)
tests/unit/                             unit test middleware, audit, otorisasi,
                                        reauth, transisi penghapusan
```

Urutan wajib 0001 → 0008. Jangan mengubah migrasi yang sudah dijalankan; buat
migrasi baru. Migrasi 0004 sengaja gagal bila `consent_records` sudah berisi
data (butuh backfill manual).

## 2. Struktur tabel dan relasi

```text
auth.users 1---1 profiles                 (trigger handle_new_user)
auth.users 1---1 profile_age_bands        (deklarasi mandiri, server-write)
auth.users 1---N user_roles               (hanya admin/super_admin yang diisi)
auth.users 1---N consent_records          (append-only, ditulis server)
consent_notices 1---N consent_records     (FK notice_version)
auth.users 1---N account_deletion_requests (user_id SET NULL saat akun dihapus)
auth.users 1---N screening_sessions
screening_sessions 1---N screening_answers
screening_sessions 1---1 screening_results
screening_results 1---N screening_explanations
auth.users 1---N ttd_schedules
auth.users 1---N ttd_logs
ttd_schedules 1---N ttd_logs              (schedule_id, on delete set null)
auth.users 1---N educational_contents     (reviewed_by, on delete set null)
auth.users 1---N admin_audit_logs         (admin_user_id, on delete set null)
```

Catatan desain:

- `profiles.age_years` opsional. Batas 5–100 hanya kewajaran data, bukan
  ambang klinis. Gating memakai `profile_age_bands` (deklarasi mandiri),
  bukan `age_years` maupun Q1.
- `profile_age_bands.age_band` ∈ `under_12`, `12_15`, `16_17`, `18_plus`.
  Tulis hanya lewat backend; client hanya membaca miliknya. Belum dipakai
  untuk pemblokiran fitur (kebijakan institusi belum ditetapkan).
- `screening_answers.sub_field` membedakan jawaban multi-nilai:
  Q19 → `hb_value_g_dl` / `hb_test_date`, Q20 → `weight_kg` / `height_cm` /
  `muac_cm`. Pertanyaan lain memakai `''`.
- `screening_answers.numeric_value between 0 and 10000` adalah batas kewajaran
  (sekaligus menolak NaN/Infinity), bukan ambang klinis.
- `educational_contents` berstatus `approved`/`published` wajib memiliki
  `source_reference`, `reviewed_by`, dan `reviewed_at`.
- `screening_results` dan `screening_explanations` hanya ditulis server
  (service role) setelah rule engine/AI; client tidak punya policy tulis.
- `consent_records` ditulis hanya server; `notice_version` harus merujuk
  `consent_notices`.
- `account_deletion_requests`: hanya baca milik sendiri oleh client; tulis
  hanya backend. Partial unique index mencegah dua permintaan `pending`.
  `user_id` dan `reviewed_by` memakai `ON DELETE SET NULL`.
- `ttd_logs` unik per `(user_id, logged_date)`. Konsekuensi bila program
  membutuhkan lebih dari satu pencatatan per hari dibahas di
  `docs/PENDING_DECISIONS.md`.
- `private.submit_screening` adalah implementasi inti. `public.submit_screening`
  adalah wrapper `SECURITY DEFINER` dengan `search_path = ''`; EXECUTE hanya
  untuk `service_role`, bukan `anon`/`authenticated`. Schema `private` tidak
  diekspos ke PostgREST.
- `service_role` (server-only) diberi grant least-privilege oleh migrasi 0008:
  SELECT untuk tabel baca, SELECT/INSERT/UPDATE untuk age band & permintaan
  hapus, INSERT untuk audit, dan tanpa DML pada tabel yang belum dipakai
  backend. Migrasi memverifikasi matriks ini dan RLS saat diterapkan.

## 3. Cara menjalankan migrasi

### Opsi A — Supabase CLI (disarankan)

```bash
npx --yes supabase@2.122.1 login
npx --yes supabase@2.122.1 link --project-ref <PROJECT_REF>
npx --yes supabase@2.122.1 db push --dry-run --linked
npx --yes supabase@2.122.1 db push --linked
```

`db push` menerapkan file di `supabase/migrations` sesuai urutan nama file dan
mencatat riwayat migrasi. Tidak memerlukan Docker. Jalankan `--dry-run` dan
tinjau hasilnya sebelum push sebenarnya.

### Opsi B — SQL Editor

Salin isi setiap file secara berurutan (0001 sampai 0008) ke SQL Editor proyek
Supabase, satu per satu. Berhenti jika ada error.

### Opsi C — psql

```bash
psql "$SUPABASE_DB_URL" -v ON_ERROR_STOP=1 \
  -f supabase/migrations/20261214090001_initial_schema.sql \
  -f supabase/migrations/20261214090002_rls_policies.sql \
  -f supabase/migrations/20261214090003_seed_demo_content.sql \
  -f supabase/migrations/20261214090004_hardening_p0.sql \
  -f supabase/migrations/20261214090005_age_band_and_deletion.sql \
  -f supabase/migrations/20261214090006_screening_submission.sql \
  -f supabase/migrations/20261214090007_expose_screening_rpc.sql \
  -f supabase/migrations/20261214090008_service_role_table_grants.sql
```

Gunakan connection string database (bukan anon key). Jangan pernah
memasukkan service-role key ke frontend.

## 4. Verifikasi cepat setelah migrasi

```sql
select tablename, rowsecurity
from pg_tables
where schemaname = 'public'
order by tablename;

select tablename, policyname, cmd, roles
from pg_policies
where schemaname = 'public'
order by tablename, policyname;

-- helper role tidak boleh ada di public
select to_regprocedure('public.is_admin()'), to_regprocedure('private.is_admin()');

-- wrapper RPC: hanya service_role
select
  has_function_privilege('service_role',
    'public.submit_screening(uuid,text,text,uuid,jsonb)', 'execute')
    as service_role_can_execute,
  has_function_privilege('anon',
    'public.submit_screening(uuid,text,text,uuid,jsonb)', 'execute')
    as anon_can_execute,
  has_function_privilege('authenticated',
    'public.submit_screening(uuid,text,text,uuid,jsonb)', 'execute')
    as authenticated_can_execute;
```

Ekspektasi: 14 tabel (termasuk `consent_notices`, `profile_age_bands`,
`account_deletion_requests`), semuanya `rowsecurity = true`;
`public.is_admin()` null; `private.is_admin()` ada; wrapper RPC
`true/false/false`.

## 5. Consent notices (wajib sebelum consent dapat dicatat)

Tidak ada notis final yang di-seed. Pemilik program harus menerbitkan notis
resmi terlebih dahulu:

```sql
insert into public.consent_notices (version, title, content_url, content_hash)
values ('1.0', '<judul notis resmi>', '<url dokumen>', '<hash dokumen>');
```

Server kemudian menulis `consent_records` setelah proses persetujuan
diverifikasi. Client tidak dapat menulis consent. Verifikasi wali final
menunggu tinjauan hukum/institusi.

## 6. Menetapkan role admin

Role hanya boleh ditulis server (service role / SQL Editor). Tidak ada policy
yang mengizinkan pengguna mengubah role.

```sql
insert into public.user_roles (user_id, role)
values ('<UUID_AKUN_ADMIN>', 'admin')
on conflict do nothing;
-- gunakan 'super_admin' untuk akses audit log lewat backend
```

Endpoint admin di backend tetap wajib memverifikasi role per request. RLS
bukan pengganti otorisasi endpoint.

## 7. Backend admin (server-only)

- Environment Cloudflare: `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`
  (tanpa prefix `VITE_`; jangan pernah masuk bundle frontend).
- Endpoint yang sudah ada:
  - `GET /api/admin/respondents?page=1&page_size=20`
  - `GET /api/admin/screenings/:id`
  - `GET /api/admin/deletion-requests?status=pending&page=1&page_size=20`
    (super_admin)
  - `POST /api/admin/deletion-requests/:id` body
    `{ "action": "approve" | "reject" | "reconcile" }` (super_admin)
- Setiap endpoint memakai `functions/api/admin/_lib/guard.ts`:
  1. verifikasi Bearer JWT melalui Supabase Auth;
  2. verifikasi role `admin`/`super_admin` (`requireSuperAdmin` untuk
     permintaan penghapusan) dari `user_roles`;
  3. tulis `admin_audit_logs` **sebelum** operasi.
- Fail closed: bila penulisan audit gagal, request tidak dilanjutkan dan
  respons 500 tanpa data.
- Metadata audit hanya boleh key skalar: `count`, `format`, `page`,
  `page_size`, `period`, `reason`, `result`, `status`. Trigger database
  menolak key lain dan nilai non-skalar.
- Ekspor dan perubahan role (tahap 12) **wajib** memakai guard yang sama dan
  aksi audit `export_data`/`change_role`.
- Residual risk: akses langsung via SQL Editor/service role tidak melalui
  audit aplikasi. Batasi ke operator tepercaya dan prosedur internal.

## 7a. Endpoint pengguna (age band & penghapusan akun)

Semua endpoint memerlukan `Authorization: Bearer <access_token>`.

- `GET /api/account/age-band` → `{ age_band, declared_at }` atau null.
- `PUT /api/account/age-band` body `{ "age_band": "12_15" }`.
  Nilai: `under_12`, `12_15`, `16_17`, `18_plus`. Ini deklarasi mandiri,
  bukan verifikasi usia.
- `GET /api/account/deletion-request` → daftar permintaan milik sendiri.
- `POST /api/account/deletion-request` body
  `{ "confirmation": "HAPUS AKUN", "reason_code": "privacy" }`.
  `reason_code` opsional: `no_longer_used`, `privacy`, `other`.
  **Wajib reautentikasi segar** (klaim `auth_time`/`amr` ≤ 10 menit) dan frasa
  konfirmasi persis. Membuat permintaan tidak menghapus akun.
- `DELETE /api/account/deletion-request` → batalkan permintaan `pending`.
- Persetujuan hanya oleh super_admin. Eksekusi memakai Auth Admin API
  (`auth.admin.deleteUser`) dari backend. Tidak ada cron/auto-delete.
  Bila Auth sukses tetapi update status gagal, respons 202 dengan
  `reconcile_required: true`; super_admin memanggil `action: "reconcile"`.

## 8. Menguji RLS

### Otomatis, lokal (tanpa kredensial Supabase)

```bash
npm run check:db     # migrasi + skenario RLS di PGlite
npm test             # unit test middleware, audit, otorisasi (Vitest)
npm run typecheck    # TS frontend + functions strict
```

`check:db` menjalankan seluruh migrasi di Postgres WASM dengan stub
`auth.uid()`, lalu mengeksekusi `supabase/tests/rls_checks.sql` (akun uji
sintetis). Output `OK` per langkah; berhenti dengan error bila ada `FAIL`.

### Manual di proyek Supabase

1. Buat 4 akun uji melalui Supabase Auth (A, B, C admin, D super_admin).
   Jangan gunakan data responden nyata.
2. Ganti UUID di blok `set_config` pada `supabase/tests/rls_checks.sql`.
3. Jalankan seluruh file di SQL Editor. Script berakhir `ROLLBACK`.
4. Ekspektasi: NOTICE `PASS ...` dan `SEMUA PEMERIKSAAN RLS LULUS`.

Skenario yang diuji:

| Skenario | Ekspektasi |
|---|---|
| A membaca/mengubah profil sendiri | diizinkan |
| A membaca/mengubah profil B | 0 baris |
| A membuat sesi/jawaban/TTD sendiri | diizinkan (draft) |
| A menulis milik B / sesi ter-submit | ditolak RLS |
| A mengubah sesi setelah submit | 0 baris |
| A memberi role admin ke diri sendiri | ditolak |
| A membaca hasil/penjelasan | hanya miliknya |
| A menulis consent (termasuk klaim wali) | ditolak |
| A membaca age band/permintaan hapus sendiri | hanya miliknya |
| A menulis/mengubah/menghapus age band atau permintaan hapus | ditolak |
| B membaca hasil/age band/permintaan hapus milik A | 0 baris |
| Admin C membaca data personal via client | 0 baris / tidak diizinkan |
| Admin C membaca audit log via client | ditolak |
| Admin C membaca age band/permintaan hapus via client | 0 baris |
| Age band di luar daftar / reason_code tidak valid | ditolak constraint |
| Dua permintaan hapus `pending` untuk satu pengguna | ditolak unique index |
| Admin C mengelola konten edukasi | diizinkan |
| Admin C menaikkan diri ke super_admin | ditolak |
| Super_admin D membaca data/audit via client | 0 baris / ditolak |
| anon membaca konten draft / menulis data | ditolak |
| anon membaca konten published & notis aktif | diizinkan |
| Metadata audit berisi PII / non-skalar | ditolak trigger |
| display_name signup > 80 / spasi | dipotong & di-trim, signup tetap sukses |

## 9. Checklist pengujian di Supabase nyata (wajib sebelum rilis)

1. Terapkan 0001–0008 pada proyek test baru; pastikan tidak ada error.
2. Signup email/password → profil otomatis (trigger) terbentuk; metadata
   `display_name` panjang/spasi tidak menggagalkan signup.
3. Jalankan `supabase/tests/rls_checks.sql` dengan 4 akun nyata di SQL Editor.
4. Uji via PostgREST memakai JWT asli tiap akun: A/B isolasi data, admin tidak
   bisa membaca data personal langsung, anon hanya konten published + notis.
5. Pastikan helper `private.*` tidak terekspos RPC; satu-satunya RPC publik
   adalah `public.submit_screening` wrapper yang hanya dapat dieksekusi
   `service_role`. Cek Supabase Security/Performance Advisors.
6. Uji endpoint Cloudflare Functions: tanpa token (401), token non-admin (403),
   admin (200 + baris audit), audit DB gagal (500, tidak ada data).
7. Verifikasi `admin_audit_logs`: baris tercipta sebelum data dibaca; metadata
   hanya key allowlist; tidak ada nama/email/jawaban/Hb.
8. Uji grant: `information_schema.role_table_grants` sesuai (client tanpa
   insert consent, tanpa insert/update/delete age band & permintaan hapus,
   tanpa select audit).
9. Uji alur penghapusan nyata:
   - pengguna tanpa reauth segar/frasa salah → 400/403;
   - permintaan kedua saat masih pending → 409;
   - admin biasa approve → 403; super_admin menyetujui miliknya → 403;
   - approve sukses → akun Auth hilang, data turunan cascade, baris
     `completed`, audit ada sebelum operasi;
   - audit DB gagal → operasi batal (500);
   - simulasi Auth sukses + update status gagal → `approved` + reconcile;
   - ulangi approve/reconcile → idempotent, tidak error.
10. Uji age band via REST: `PUT` dengan nilai valid tersimpan; nilai lain 400;
    client tidak bisa menulis langsung (grant/RLS).
11. Uji constraint via REST: sesi submitted terkunci, konten tanpa reviewer
    ditolak, numeric NaN/negatif ditolak, consent dengan versi notis tak
    dikenal ditolak.
12. EXPLAIN policy berat (`screening_answers`, `ttd_logs`) di bawah role
    authenticated untuk memastikan index terpakai.
13. Konfirmasi tidak ada service-role key di bundle frontend maupun log.
14. Verifikasi backup/PITR dan prosedur restore sebelum rilis; konfirmasi
    backup tetap menyimpan salinan akun yang dihapus sampai masa simpan
    provider berakhir.
15. Uji beban 40 pengguna aktif bersamaan pada tahap akhir (lihat TESTING.md).

## 10. Rollback

Tidak ada migrasi `down`. Untuk development gunakan `supabase db reset`
(proyek lokal). Di proyek remote, drop objek secara manual dengan urutan
terbalik hanya jika disetujui; ini menghapus data.
