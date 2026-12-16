# SIRANI — Database Schema

**Versi:** 1.0-draft

Skema berikut merupakan rancangan awal. Nama kolom dan constraint final dapat disesuaikan, tetapi prinsip kepemilikan data, minimisasi, dan RLS wajib dipertahankan.

## 1. Entitas

### `profiles`
| Kolom | Tipe | Catatan |
|---|---|---|
| `id` | UUID PK | Sama dengan `auth.users.id` |
| `display_name` | text | Nama tampilan seperlunya; maksimum 80 karakter (trigger signup memotong) |
| `age_years` | smallint/null | Opsional; batas kewajaran 5–100 (bukan ambang klinis). Bukan pengganti `profile_age_bands` dan bukan sumber gating |
| `created_at` | timestamptz | Server timestamp |
| `updated_at` | timestamptz | Server timestamp |

Hindari menyimpan alamat, nomor identitas nasional, atau data sensitif lain bila tidak dibutuhkan.

### `user_roles`
| Kolom | Tipe | Catatan |
|---|---|---|
| `user_id` | UUID FK | Pengguna |
| `role` | enum/text | `user`, `admin`, `super_admin` |
| `created_at` | timestamptz | Audit |

Role tidak boleh dapat diubah sendiri oleh pengguna biasa.

### `profile_age_bands`
Deklarasi mandiri kelompok usia. **Bukan verifikasi usia/identitas** dan belum dipakai untuk pemblokiran fitur (menunggu kebijakan institusi).

| Kolom | Tipe | Catatan |
|---|---|---|
| `user_id` | UUID PK/FK | Satu baris per pengguna; cascade saat akun dihapus |
| `age_band` | text | `under_12`, `12_15`, `16_17`, `18_plus` |
| `declared_at` | timestamptz | Waktu deklarasi pertama |
| `updated_at` | timestamptz | Diperbarui trigger |

Client hanya boleh membaca miliknya; insert/update/delete hanya lewat backend (service role). Tidak menyimpan tanggal/tahun lahir. Q1 kuesioner tetap dipertahankan sebagai usia konteks sesi dan tidak diubah.

### `consent_notices`
| Kolom | Tipe | Catatan |
|---|---|---|
| `version` | text PK | Versi pemberitahuan |
| `title` | text | Judul notis |
| `content_url` | text/null | Tautan dokumen notis |
| `content_hash` | text/null | Hash isi notis |
| `effective_from` | timestamptz | Berlaku sejak |
| `active` | boolean | Hanya notis aktif yang dapat dibaca publik |

### `consent_records`
Catatan keputusan consent (append-only). **Ditulis hanya oleh server** setelah proses verifikasi; client tidak boleh membuat klaim consent, termasuk klaim consent wali.

| Kolom | Tipe | Catatan |
|---|---|---|
| `id` | UUID PK | |
| `user_id` | UUID FK | Subjek consent |
| `notice_version` | text FK | Merujuk `consent_notices.version` |
| `status` | text | `granted` / `withdrawn` |
| `actor_type` | text | `self` / `guardian` |
| `consent_method` | text | `digital` / `offline_school` / `institution` |
| `evidence_ref` | text/null | Referensi bukti opaque; jangan simpan identitas wali di sini |
| `age_band_at_consent` | text/null | Konteks kelompok usia saat consent |
| `purpose` | text | `service` / `health_data` / `ai_explanation`; default `health_data` (migrasi 0011) |
| `decided_at` | timestamptz | Waktu keputusan |
| `created_at` | timestamptz | Audit |

`purpose` ditambahkan pada migrasi `20261214090011_privacy_consent.sql`.
Migrasi itu juga meng-seed notis draft `sirani-privacy-2026-12-draft`
(`/privacy`) dan memberi grant minimum ke `service_role` (select notis;
select+insert catatan). Purpose `ai_explanation` belum diaktifkan.

Alur verifikasi wali final **belum diimplementasikan** dan menunggu tinjauan hukum/institusi (lihat `docs/PENDING_DECISIONS.md`). Persetujuan mandiri belum dianggap cukup untuk seluruh pengguna usia 12–15 tahun.

### `account_deletion_requests`
Permintaan penghapusan akun. Client hanya membaca miliknya; semua tulis lewat backend. Tidak menyimpan nama, email, atau data kesehatan.

| Kolom | Tipe | Catatan |
|---|---|---|
| `id` | UUID PK | |
| `user_id` | UUID FK/null | `ON DELETE SET NULL`; menjadi null setelah akun dihapus |
| `status` | text | `pending`, `approved`, `rejected`, `cancelled`, `completed`, `failed` |
| `reason_code` | text/null | `no_longer_used`, `privacy`, `other` |
| `requested_at` | timestamptz | |
| `reviewed_by` | UUID FK/null | Super admin penerima keputusan; `ON DELETE SET NULL` |
| `reviewed_at` | timestamptz/null | |
| `completed_at` | timestamptz/null | Wajib terisi saat status `completed` |
| `failure_code` | text/null | Kode teknis, tanpa PII |
| `created_at`, `updated_at` | timestamptz | |

- Partial unique index `(user_id) where status = 'pending'`: satu permintaan aktif per pengguna.
- Alur: pengguna mengajukan (reauth segar + frasa `HAPUS AKUN`) → super_admin menyetujui/menolak → backend memanggil Auth Admin API. Tidak ada cron/auto-delete.
- Idempotent/rekonsiliasi: approve pada status `completed` = no-op; `deleteUser` "not found" dianggap sukses; bila Auth sukses tetapi update status gagal, permintaan tetap `approved` dan dapat direkonsiliasi lewat aksi `reconcile`.
- Dampak cascade saat penghapusan: profil, role, consent, sesi/jawaban/hasil/penjelasan, jadwal & log TTD terhapus. Audit log dipertahankan; `reviewed_by`/`admin_user_id` menjadi null.

### `screening_sessions`
| Kolom | Tipe | Catatan |
|---|---|---|
| `id` | UUID PK | ID sesi |
| `user_id` | UUID FK | Pemilik |
| `questionnaire_code` | text | Mis. `SIRANI` |
| `questionnaire_version` | text | Versi instrumen |
| `ruleset_version` | text | Versi aturan |
| `status` | text | draft/submitted/processed |
| `submitted_at` | timestamptz | Waktu submit |
| `client_request_id` | UUID/null | Idempotency key dari klien; partial unique `(user_id, client_request_id)` |
| `created_at` | timestamptz | Waktu dibuat |

Submit skrining (Stage 4.4) memakai RPC `private.submit_screening` (migrasi `0006`): menyimpan sesi `submitted` + seluruh baris jawaban dalam satu transaksi, security definer, dan idempoten terhadap `(user_id, client_request_id)`. Fungsi tidak di-grant ke `anon`/`authenticated`; hanya `service_role` (dan pemilik/`postgres`) yang dapat memanggil, sehingga klien tidak bisa menulis langsung ke tabel.

### `screening_answers`
| Kolom | Tipe | Catatan |
|---|---|---|
| `id` | UUID PK | |
| `session_id` | UUID FK | Sesi |
| `question_number` | smallint | 1–20 |
| `sub_field` | text | Pembeda jawaban multi-nilai; `''` untuk pertanyaan biasa. Q19: `hb_value_g_dl`/`hb_test_date`; Q20: `weight_kg`/`height_cm`/`muac_cm` |
| `answer_code` | text/null | Kode jawaban stabil dari kontrak (contoh: `ya`, `belum`, `setiap_hari`, `belum_menstruasi`) |
| `answer_text` | text/null | Untuk isian angka/teks yang diperlukan |
| `numeric_value` | numeric/null | Usia/Hb/antropometri bila sesuai |
| `unit` | text/null | g/dL, kg, cm |
| `raw_payload` | jsonb | Hanya jika diperlukan dan tervalidasi |

Constraint unik `(session_id, question_number, sub_field)`. Validasi rentang dan pilihan jawaban di server. Jangan menyimpan jawaban yang tidak ditanyakan sebagai jawaban negatif.

### `screening_results`
| Kolom | Tipe | Catatan |
|---|---|---|
| `id` | UUID PK | |
| `session_id` | UUID FK unique | Satu hasil per sesi |
| `engine_version` | text | Versi kode/aturan |
| `findings` | jsonb | Flags dan penjelasan faktual |
| `hb_assessment` | jsonb | Terpisah dari temuan kuesioner |
| `follow_up` | jsonb | Tindakan edukatif yang disetujui |
| `created_at` | timestamptz | |

Jangan menyimpan label diagnosis atau skor tak tervalidasi.

Catatan Stage 6.4.1: kolom di atas berasal dari rancangan awal dan **belum**
dapat menyimpan kontrak hasil Stage 6.3.3 secara utuh. Rencana penambahan kolom
`result`/`contract_version` dan RPC atomik ada di §6 (belum diterapkan).

### `screening_explanations`
| Kolom | Tipe | Catatan |
|---|---|---|
| `id` | UUID PK | |
| `result_id` | UUID FK | |
| `provider` | text | TokenHarbor |
| `model_id` | text | Model yang digunakan |
| `prompt_version` | text | Versi prompt |
| `explanation` | jsonb/text | Output tervalidasi |
| `status` | text | success/fallback/failed |
| `created_at` | timestamptz | |

### `ttd_schedules`
- `id`, `user_id`, `preferred_day`, `active`, `created_at`, `updated_at`.
- Frekuensi dan instruksi jadwal harus ditentukan berdasarkan pedoman resmi dan persetujuan tenaga kesehatan, bukan asumsi implementasi.

### `ttd_logs`
- `id`, `user_id`, `schedule_id`, `logged_date`, `status`, `note`, `created_at`.
- Hindari menyimpan detail kesehatan bebas yang tidak diperlukan.
- Saat ini constraint unik `(user_id, logged_date)` membatasi satu log per pengguna per tanggal. Konsekuensi dan opsi perubahan dibahas di `docs/PENDING_DECISIONS.md`; belum diubah tanpa keputusan pemilik program.

### `educational_contents`
- `id`, `title`, `slug`, `content_type`, `body`, `asset_url`, `source_reference`, `reviewed_by`, `reviewed_at`, `status`, `created_at`, `updated_at`.
- Hanya konten berstatus approved/published yang tampil ke pengguna.

### `admin_audit_logs`
- `id`, `admin_user_id`, `action`, `resource_type`, `resource_id`, `metadata`, `created_at`.
- Catat akses detail dan ekspor data sensitif. Jangan masukkan rahasia atau isi data berlebihan ke metadata.
- Untuk aksi pengguna pada alur penghapusan akun (pengajuan/pembatalan), `admin_user_id` menyimpan UUID pelaku (pengguna) karena belum ada kolom aktor terpisah; aksi admin tetap memakai kolom yang sama.

## 2. Relasi

```text
auth.users 1---1 profiles
auth.users 1---1 profile_age_bands          (deklarasi mandiri; server-write)
auth.users 1---N user_roles
auth.users 1---N consent_records
consent_notices 1---N consent_records
auth.users 1---N account_deletion_requests  (user_id SET NULL saat akun dihapus)
auth.users 1---N screening_sessions
screening_sessions 1---N screening_answers
screening_sessions 1---1 screening_results
screening_results 1---N screening_explanations (atau 1---1 bila hanya satu penjelasan aktif)
auth.users 1---N ttd_schedules
auth.users 1---N ttd_logs
```

## 3. RLS dan Otorisasi

- `profiles`: pengguna hanya membaca/mengubah profil sendiri.
- `screening_sessions`: pengguna hanya mengakses sesi miliknya.
- `screening_answers`: akses hanya melalui kepemilikan sesi.
- `private.submit_screening`: RPC security definer; otorisasi pemilik dilakukan di backend sebelum dipanggil (service role), dan RPC tidak diekspos ke `anon`/`authenticated`.
- `screening_results` dan `screening_explanations`: pemilik sesi dapat membaca miliknya. Admin **tidak** diberi policy baca langsung; akses admin melalui backend Cloudflare Functions yang memverifikasi JWT/role dan menulis audit sebelum membaca data.
- `ttd_schedules`/`ttd_logs`: hanya pemilik.
- `educational_contents`: konten published dapat dibaca publik; perubahan hanya admin/super_admin (role editor tidak digunakan).
- `admin_audit_logs`: ditulis hanya server; tidak ada akses client. Bacaan untuk super_admin melalui backend dengan audit. `metadata` dibatasi allowlist key skalar (tanpa nama/email/jawaban/Hb).
- `consent_records`: baca milik sendiri; tulis hanya server setelah verifikasi (lihat `docs/PENDING_DECISIONS.md`).
- `profile_age_bands`: baca milik sendiri; tidak ada grant/policy tulis untuk client. Perubahan hanya lewat backend.
- `account_deletion_requests`: baca milik sendiri; tidak ada grant/policy insert/update/delete untuk client. Admin/super_admin tidak mendapat akses client; persetujuan/penolakan hanya lewat backend (super_admin) dan diaudit.
- Role admin diverifikasi secara server-side dan tidak dipercaya dari request body.
- Service-role key tidak pernah berada di frontend.

## 4. Indeks dan Integritas

- Index `screening_sessions(user_id, submitted_at desc)`.
- Index `screening_answers(session_id, question_number)`.
- Partial unique index `screening_sessions(user_id, client_request_id) where client_request_id is not null` (idempotensi submit).
- Index `ttd_logs(user_id, logged_date desc)`.
- Partial unique index `account_deletion_requests(user_id) where status = 'pending'` dan index `(status, requested_at desc)`.
- Index pada kolom filter admin yang benar-benar digunakan.
- Foreign key dengan kebijakan delete yang ditinjau; penghapusan akun harus menangani data turunan secara konsisten.
- Simpan versi questionnaire/ruleset agar hasil historis dapat ditelusuri.

## 5. Retensi dan Penghapusan

Tetapkan kebijakan retensi bersama pemilik program dan penanggung jawab privasi. Dukung permintaan akses/koreksi/penghapusan sesuai kewajiban yang berlaku. Backup dan log juga harus masuk pertimbangan retensi.

Permintaan penghapusan akun sudah diimplementasikan (tabel `account_deletion_requests`, alur backend, eksekusi manual oleh super_admin). **Tidak ada penghapusan otomatis/cron dan belum ada masa retensi final**; opsi retensi/backup ada di `docs/PENDING_DECISIONS.md`. Backup/PITR tetap menyimpan salinan sampai masa simpan provider berakhir — harus dijelaskan saat kebijakan retensi disahkan.

## 6. Integrasi Hasil Rule Engine (Stage 6.4.4 — lapisan database diterapkan)

Ringkasan arsitektur ada di `docs/SYSTEM_DESIGN.md` §10. Kolom, constraint, dan RPC di bagian ini **sudah diterapkan** pada migrasi
`20261214090009_screening_result_contract.sql`; integrasi API/frontend tetap
belum dikerjakan.

### 6.1 Kesenjangan skema aktual

`screening_results` aktual hanya punya:

- `engine_version text not null`
- `findings jsonb not null default '[]'` (array)
- `hb_assessment jsonb not null default '{"status":"not_assessed"}'` (object)
- `follow_up jsonb not null default '[]'` (array)
- `session_id uuid unique`, `created_at`

Kontrak Stage 6.3.3 membutuhkan `scope_status`, `data_status`,
`screening_summary`, `hb_assessment` (string enum), `pregnancy_status`,
`findings` (daftar kode), `consistency_warnings`, `follow_up` (string enum).
`hb_assessment` dan `follow_up` yang ada bertipe berbeda.

### 6.2 Kolom additive (diterapkan di migrasi 0009)

Kolom baru `screening_results` — semuanya **nullable** agar baris lama tetap
valid:

| Kolom | Tipe | Null | Constraint |
|---|---|---|---|
| `result` | `jsonb` | ya (legacy) | `result is null or jsonb_typeof(result) = 'object'` |
| `contract_version` | `text` | ya (legacy) | `char_length` 1–40; pola `^hemosys-result/[0-9]+\.[0-9]+$` |
| `ruleset_version` | `text` | ya (legacy) | `char_length` 1–40 |

Constraint pasangan:

```sql
check (
  (result is null and contract_version is null and ruleset_version is null)
  or
  (result is not null and contract_version is not null and ruleset_version is not null)
)
```

- `engine_version` tetap `not null` (sudah ada); baris baru selalu diisi.
- RPC baru mewajibkan `result`/`contract_version`/`ruleset_version` non-null
  untuk setiap hasil baru. Tidak ada constraint global NOT NULL, sehingga baris
  historis tanpa hasil tetap valid.
- Pertahankan kolom legacy (`findings`, `hb_assessment`, `follow_up`) agar
  migration additive; backend/admin membaca `result` sebagai sumber utama.
- Isi `screening_sessions.ruleset_version` dengan versi ruleset final, bukan
  `0.0-pending`; `screening_results.engine_version` + `ruleset_version` +
  `contract_version` mengunci konteks hasil. `ruleset_version` diduplikasi ke
  baris hasil agar hasil dapat diaudit mandiri meski metadata sesi berubah pada
  masa depan (sesi saat ini immutable; duplikasi disengaja dan terbatas).
- Index tidak berubah; `session_id unique` sudah menjamin satu hasil per sesi.
- Versi hasil dibekukan: `hemosys-engine/1.0.0`, `hemosys-ruleset/1.0.0`,
  `hemosys-result/1.0` (lihat `docs/SYSTEM_DESIGN.md` §10.10).

### 6.3 RPC atomik (diterapkan di migrasi 0009)

- `public.submit_screening_with_result` (wrapper) dan
  `private.submit_screening_with_result` (`security definer`,
  `search_path=''`) menyimpan sesi + jawaban + `screening_results` dalam satu
  transaksi.
- Argumen: `p_user_id`, `p_questionnaire_version`, `p_ruleset_version`,
  `p_client_request_id`, `p_answers`, `p_engine_version`, `p_contract_version`,
  `p_result`; mengembalikan `uuid` session id.
- `p_answers` wajib object dengan `rows` array berisi object baris jawaban.
- `p_contract_version` wajib persis `hemosys-result/1.0`; `p_result` divalidasi
  struktur dan kode finding/warning di database tanpa menghitung ulang Hb.
- Idempotensi tetap `(user_id, client_request_id)`;
  `screening_results.session_id` unique mencegah duplikasi hasil. Retry tidak
  menambah jawaban/hasil, tidak menimpa hasil/versi, dan tidak mem-backfill
  sesi lama.
- EXECUTE wrapper hanya `service_role`; `anon`/`authenticated` ditolak.
  Fungsi `private.*` baru tidak di-grant ke `service_role`; wrapper memanggilnya
  sebagai definer owner.
- `service_role` **tidak** mendapat INSERT/UPDATE langsung pada
  `screening_results`; penulisan hanya lewat RPC.
- RPC lama `public.submit_screening` dipertahankan tanpa perubahan.

### 6.4 Sesi lama

Sesi Stage 4.4 tidak punya `screening_results`. Keputusan: biarkan `result`
`null`, API mengembalikan `result_status=not_recorded`, UI menampilkan fallback,
dan **tidak ada** backfill otomatis. Bila baris hasil ada tetapi
`contract_version` tidak didukung atau JSON rusak, API mengembalikan
`result_status=unavailable`; tidak ada interpretasi ulang dengan engine terbaru.

### 6.5 Verifikasi yang sudah dijalankan (PGlite)

- `supabase/tests/rls_checks.sql` memverifikasi: kolom baru nullable,
  constraint lengkap, unique `screening_results.session_id`, baris lama tetap
  valid, RPC baru atomik/idempoten/tidak menimpa hasil, rollback saat insert
  gagal, validasi bentuk/enum/kode/scope, `anon`/`authenticated` ditolak,
  `service_role` hanya lewat RPC.
- `scripts/check-rls.mjs` menjalankan seluruh migrasi 0001–0009 dari database
  kosong.
- Runtime mock (`scripts/mock-supabase.mjs`) sudah meniru
  `submit_screening_with_result`, kolom hasil, duplicate/first-write-wins, dan
  sesi lama tanpa hasil untuk Stage 6.4.5. Mock tetap bukan Supabase produksi.
- Batas: PGlite bukan Supabase produksi. Auth/JWT asli, PostgREST, dan
  perilaku `service_role`/BYPASSRLS remote belum diuji di sini.

### 6.6 DDL migration 0009 (diterapkan)

```sql
alter table public.screening_results
  add column result jsonb,
  add column contract_version text,
  add column ruleset_version text;

alter table public.screening_results
  add constraint screening_results_result_object_shape
    check (result is null or jsonb_typeof(result) = 'object'),
  add constraint screening_results_contract_version_length
    check (contract_version is null or char_length(contract_version) between 1 and 40),
  add constraint screening_results_contract_version_format
    check (contract_version is null
      or contract_version ~ '^hemosys-result/[0-9]+\.[0-9]+$'),
  add constraint screening_results_ruleset_version_length
    check (ruleset_version is null or char_length(ruleset_version) between 1 and 40),
  add constraint screening_results_version_triple
    check (
      (result is null and contract_version is null and ruleset_version is null)
      or
      (result is not null and contract_version is not null and ruleset_version is not null)
    );
```

RPC baru, grant, dan wrapper dibuat di migration yang sama tanpa mengubah RLS
atau tabel lain. Tidak ada NOT NULL global pada kolom baru. DDL di atas adalah
kutipan aktual dari `20261214090009_screening_result_contract.sql`.
