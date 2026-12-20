# SIRANI — Keputusan yang Masih Menunggu Persetujuan

Dokumen ini mencatat keputusan yang sudah diambil dan hal yang **belum final**.
Tidak ada aturan klinis, masa retensi, atau alur hukum baru yang ditetapkan di
sini tanpa persetujuan pemilik program/peninjau berwenang.

## 1. Age band — SUDAH DIPUTUSKAN (D), kebijakan akses BELUM

Keputusan pemilik program: gunakan **age_band saja** (bukan tanggal/tahun
lahir), nilai `under_12`, `12_15`, `16_17`, `18_plus`, disimpan di
`public.profile_age_bands` dan hanya ditulis lewat backend.

Implementasi (migrasi 0005 + endpoint `/api/account/age-band`):

- Client hanya membaca miliknya; tidak ada insert/update/delete untuk client.
- Nilai adalah **deklarasi mandiri**, bukan verifikasi usia/identitas.
- Q1 kuesioner tetap dipertahankan sebagai usia konteks sesi; bukan pengganti
  `age_band`.
- Tidak ada pemblokiran fitur atau kewajiban consent wali berdasarkan band.
- Tidak ada aturan klinis dari band.

**Masih menunggu keputusan institusi:**

| Kelompok | Status kelayakan akses |
|---|---|
| `under_12` | belum ditetapkan |
| `12_15` | belum ditetapkan; kemungkinan terkait consent wali |
| `16_17` | belum ditetapkan |
| `18_plus` | belum ditetapkan |

Juga belum ditetapkan: cara verifikasi (bila diperlukan), konsekuensi bila
pengguna salah memilih band, dan kewajiban consent ulang saat band berubah.
Jangan mengaktifkan gating sebelum keputusan ini.

## 2. Penghapusan akun — SUDAH DIIMPLEMENTASIKAN (manual)

Sesuai persetujuan:

- Pengguna: ajukan (`POST`, butuh reautentikasi segar maksimal 10 menit via
  `auth_time`/`amr` + frasa `HAPUS AKUN`), lihat status, batalkan.
- Client tidak dapat insert/update/delete tabel; semua lewat backend.
- Hanya `super_admin` yang dapat approve/reject/reconcile; self-review ditolak.
- Audit ditulis sebelum operasi; audit gagal = operasi batal.
- Idempotent: approve pada `completed` = no-op; `deleteUser` not-found =
  sukses. Bila Auth sukses tetapi update status gagal → tetap `approved` +
  `reconcile_required`; super_admin memakai `action: "reconcile"`.
- `user_id`/`reviewed_by` FK `ON DELETE SET NULL`; tabel tidak menyimpan nama,
  email, atau data kesehatan.
- Tidak ada cron/auto-delete.

**Masih menunggu keputusan/implementasi:**

- Notifikasi email saat permintaan diajukan/disetujui (belum ada).
- Apakah perlu masa tenggang yang dapat dibatalkan (saat ini tidak; eksekusi
  terjadi saat approve).
- Kebijakan retensi baris `account_deletion_requests` (rejected/cancelled/
  completed) — lihat §3.
- Dampak backup/PITR: salinan akun tetap ada sampai masa simpan provider
  berakhir; perlu dijelaskan di notis privasi.

## 3. Retensi dan backup — BELUM FINAL, tidak ada auto-delete

Audit rinci: `docs/DATA_RETENTION.md`, `docs/BACKUP_RECOVERY.md`. Backup/PITR
belum dikonfigurasi/diverifikasi. Belum ada durasi final dan belum ada
penghapusan otomatis. Opsi awal:

| Data | Opsi retensi |
|---|---|
| Draft skrining terbengkalai | 30 hari |
| Sesi submitted + hasil + penjelasan | 24 bulan atau sampai hapus akun |
| Consent records | selama akun aktif + 12–24 bulan |
| Age band | selama akun aktif (cascade) |
| Permintaan penghapusan akun | 12–24 bulan setelah selesai/dibatalkan |
| Audit log | 12–24 bulan |
| Backup | ikuti setting provider; verifikasi periode & restore |

Rancangan konfigurasi (belum dibuat/diaktifkan): tabel
`retention_policies(kind text PK, retention_days integer, enabled boolean,
approved_by uuid, approved_at timestamptz)` atau file konfigurasi server,
dibaca oleh job cleanup manual terjadwal. **Jangan membuat cron/auto-delete**
sampai kebijakan di atas disahkan.

Dampak backup/PITR: penghapusan akun menghapus baris aktif, tetapi backup
historis tetap memuat data sampai masa simpan berakhir. Restore dapat
memunculkan kembali data yang sudah dihapus; prosedur restore harus
memperhitungkan permintaan penghapusan yang sudah selesai.

## 4. Constraint unik TTD harian — DIPERTAHANKAN sementara

Keputusan: pertahankan `unique (user_id, logged_date)`.

Konsekuensi bila satu pengguna memiliki lebih dari satu jadwal TTD:

- Hanya boleh ada satu log per pengguna per tanggal; mencatat beberapa
  jadwal/dosis pada hari yang sama akan gagal.
- Jika program TTD berubah menjadi multi-dosis/hari, constraint harus diubah
  (mis. `(user_id, schedule_id, logged_date)`) atau dilonggarkan.
- Menghapus log lama membebaskan tanggal; unggahan ulang perlu idempotensi
  di server.
- Update status pada tanggal yang sama masih memungkinkan, tetapi tidak
  menambah entri baru.

Belum diubah; menunggu konfirmasi alur program TTD (frekuensi, jumlah jadwal,
definisi “terlewat”).

## 5. Verifikasi consent wali — DITUNDA

Perlindungan saat ini: `consent_records` hanya ditulis server; client tidak
dapat memalsukan consent/consent wali; `notice_version` divalidasi FK;
`actor_type`, `consent_method`, `evidence_ref`, `age_band_at_consent` tersedia.

Masih membutuhkan tinjauan institusi/hukum:

- Definisi kelompok yang wajib consent wali dan bukti yang sah.
- Alur verifikasi (mis. token/kanal, kedaluwarsa, penyimpanan kontak wali
  minimal) dan retensinya.
- Teks notis privasi final, termasuk penggunaan AI dan backup/PITR.
- Penanganan consent saat band berubah atau pengguna hampir dewasa.

Jangan mengaktifkan verifikasi wali atau memblokir fitur sebelum keputusan ini.

## 6. Validasi Supabase Cloud — BELUM

Seluruh pengujian saat ini lokal: PGlite (migration + RLS dengan `auth.uid()`
tiruan) dan Vitest (mock `SupabaseClient`). Auth nyata, JWT, PostgREST/grant,
Auth Admin API, dan perilaku reautentikasi **belum diuji** di Supabase.
Checklist ada di `docs/DATABASE_SETUP.md` §9 dan evaluasi local stack di
`docs/ENVIRONMENTS.md`.

## 7. Integrasi rule engine ke screening_results — FRONTEND PRESENTASI DITERAPKAN (Stage 6.4.6)

Rencana final ada di `docs/SYSTEM_DESIGN.md` §10 dan `docs/DATABASE_SCHEMA.md`
§6. Migrasi `20261214090009_screening_result_contract.sql`, RPC atomik, backend
API, dan presentasi result di frontend sudah diterapkan; AI explanation belum.
Keputusan Stage 6.4.2/6.4.4/6.4.5/6.4.6:

- Kolom `result`/`contract_version`/`ruleset_version` **nullable** untuk baris
  lama; RPC baru mewajibkan non-null untuk hasil baru.
- Versi: `hemosys-engine/1.0.0`, `hemosys-ruleset/1.0.0`,
  `hemosys-result/1.0`; `RULESET_VERSION_PENDING` hanya untuk data historis.
- Sesi lama: `result:null`, `result_status=not_recorded`, tanpa backfill.
- List riwayat: `has_result` saja; detail memiliki `result_status`.
- Retry: first-write-wins; hasil + versi asli dipertahankan.
- RPC 0009: `p_answers` object `{ "rows": [ ... ] }`; `p_contract_version` wajib
  `hemosys-result/1.0`; validasi struktural/enum/kode di database; EXECUTE hanya
  `service_role`; tanpa INSERT/UPDATE langsung ke `screening_results`.
- Backend Stage 6.4.5: `evaluateScreening()` dan `validateScreeningResult()`
  dijalankan server-side; versi dari `version.ts`; POST/detail/admin mengembalikan
  `result` + `result_status`; list hanya `has_result`.
- Admin memakai backend audited; tanpa policy RLS admin baru; kolom legacy tidak
  ditampilkan sebagai hasil klinis; `explanation` masih `null`.
- Frontend Stage 6.4.6: `ScreeningResultView` menampilkan `available`;
  `not_recorded`/`unavailable` memakai pesan aman; riwayat memakai `has_result`;
  tidak ada perhitungan ulang atau aturan klinis di browser; token/AI belum
  dihubungkan.
- Verifikasi Stage 6.4.7: viewport 360×800, 390×844, 768×1024, 1440×900;
  tidak ada overflow horizontal; heading/focus/status/contrast dasar diperiksa;
  live region completion ditambahkan. Uji screen reader manual, zoom/reflow,
  perangkat fisik, dan automated axe **belum** dilakukan.
- Wording Hb “ringan/sedang/berat” tetap berasal dari kontrak dan berstatus
  `PENDING_CLINICAL_REVIEW`; bukan kategori klinis baru.

Ditolak/tidak dilakukan: NOT NULL global pada kolom hasil, backfill otomatis,
penafsiran ulang hasil lama dengan engine terbaru, grant tulis langsung ke
`service_role`, dan menyimpan metadata versi di dalam JSON `result`.

Ditunda (tidak menghambat implementasi): penggunaan status `processed` untuk
penjelasan AI, dan kebijakan pembacaan future minor contract di luar
`hemosys-result/1.0`. Tidak ada keputusan klinis baru; integrasi tetap
`PENDING_CLINICAL_REVIEW`.

## Consent dan privasi (Stage 7.2) �" sebagian diputuskan, sisanya menunggu

Diputuskan untuk implementasi teknis (dapat diubah bila institusi memutuskan
lain):

- Persetujuan dipisah per `purpose`: `service`, `health_data`, `ai_explanation`.
- `POST /api/screenings` fail-closed: tanpa consent `service` + `health_data`
  untuk versi notis aktif, request ditolak `403`.
- Notice v2 **`sirani-privacy-2026-12-v2`** diputuskan pemilik untuk digunakan;
  informasi yang belum tersedia dinyatakan belum tersedia, bukan placeholder.
  Bukan klaim kepatuhan. Notice lama dinonaktifkan tetapi tetap disimpan sebagai
  histori; consent lama tidak otomatis berlaku untuk v2.
- Persetujuan AI belum diaktifkan; schema tetap siap.

Belum diputuskan / menunggu peninjauan (jangan diterapkan sepihak):

- Persetujuan wali 12–15 tahun: verifikasi, format rekaman, dan penegakan.
- Penarikan consent: cara pengguna menarik, efek ke data/catatan yang ada.
- Kebijakan retensi final, jadwal purge, dan masa simpan cadangan/PITR.
- Kontak pengelola, kanal pengaduan, dan tinjauan hukum atas teks notis.
- Perlukah gating consent untuk TTD dan riwayat skrining.
- Pengaktifan AI untuk data kesehatan nyata dan consent terpisahnya.

## Rate limiting production (Stage 7.3 follow-up)

Sudah diputuskan secara teknis:

- Adapter rate limiting memakai binding Cloudflare bila tersedia.
- Local/dev/testing **fail-open**; mode wajib (`RATE_LIMIT_ENFORCEMENT=required`
  atau `ENVIRONMENT=production`) menghasilkan **503** bila limiter tidak ada/gagal,
  dan **429** bila batas tercapai. Keduanya dibedakan.
- Rate limiting **belum aktif** di production dan belum boleh diklaim aktif.

Temuan kompatibilitas: Wrangler `4.86.0` menolak `ratelimits` pada config Pages
(`pages_build_output_dir`), jadi native Rate Limiting binding tidak bisa
dideklarasikan untuk Pages saat ini.

Belum diputuskan / menunggu pemilik:

- Mekanisme production: rekomendasi teknis (Stage 7.6) adalah mulai dari WAF
  Rate Limiting Rules, lalu KV/DO bila butuh batas per pengguna, dan hanya
  pindah API ke Worker bila binding native benar-benar diperlukan. Lihat
  `docs/SECURITY.md` A12.
- Cakupan V2: endpoint berlimiter aplikasi = `POST /api/screenings/v2`,
  `POST /api/account/consent`, `PUT /api/ttd/schedule`, `POST/DELETE /api/ttd/logs`,
  `POST /api/screenings/:id/explanation`, `POST/DELETE /api/account/deletion-request`,
  serta endpoint `auth` (IP). Endpoint GET histori/detail, `GET /api/ttd`, dan
  seluruh `/api/admin/*` belum memakai limiter aplikasi (admin sudah `requireAdmin`).
- Batas final per kategori (nilai di kode hanya usulan/dokumentasi).
- Apakah mode wajib diaktifkan sebelum/bersamaan dengan peluncuran. **Penting:**
  bila `ENVIRONMENT=production` atau `RATE_LIMIT_ENFORCEMENT=required` diset tanpa
  binding limiter yang tersedia, seluruh endpoint berlimiter akan mengembalikan
  **503 fail-closed**. Sebelum WAF/limiter terpasang, pertahankan
  `RATE_LIMIT_ENFORCEMENT=optional` (atau kosong) dan jangan set
  `ENVIRONMENT=production`; aktifkan mode wajib hanya setelah mekanisme limiter
  terbukti berjalan.
- Kebijakan saat limiter gagal di production (503) dan komunikasi ke pengguna.
