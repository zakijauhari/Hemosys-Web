# SIRANI - Retensi & Penghapusan Data (Stage 7.5)

Status: **audit + usulan**. Belum ada periode retensi final, belum ada
penghapusan otomatis/cron, dan belum ada purge job. Semua masa retensi di bawah
**memerlukan persetujuan pemilik sistem/penanggung jawab privasi**.

## 1. Inventori tabel dan relasi

Pemilik data pengguna adalah `auth.users` (Supabase Auth, dikelola provider).

| Tabel | Isi | FK / perilaku hapus |
|---|---|---|
| `auth.users` | Akun, email, metadata auth | Dihapus lewat Auth Admin API |
| `public.profiles` | Nama tampilan, usia opsional | `id -> auth.users` **cascade** |
| `public.user_roles` | Role elevated | `user_id -> auth.users` **cascade** |
| `public.profile_age_bands` | Kelompok usia deklarasi mandiri | `user_id -> auth.users` **cascade** |
| `public.consent_records` | Catatan consent per `purpose` | `user_id -> auth.users` **cascade**; `notice_version -> consent_notices` **restrict** |
| `public.consent_notices` | Versi notis privasi | Tanpa data pengguna; dipertahankan |
| `public.screening_sessions` | Sesi skrining | `user_id -> auth.users` **cascade** |
| `public.screening_answers` | 20 jawaban (termasuk Hb/antropometri) | `session_id -> screening_sessions` **cascade** |
| `public.screening_results` | Hasil rule engine | `session_id -> screening_sessions` **cascade** |
| `public.screening_explanations` | Penjelasan AI tervalidasi | `result_id -> screening_results` **cascade** |
| `public.ttd_schedules` | Jadwal TTD | `user_id -> auth.users` **cascade** |
| `public.ttd_logs` | Log checklist TTD | `user_id -> auth.users` **cascade**; `schedule_id` **set null** |
| `public.account_deletion_requests` | Bukti proses hapus | `user_id`/`reviewed_by -> auth.users` **set null**; baris dipertahankan |
| `public.admin_audit_logs` | Audit operasional | `admin_user_id -> auth.users` **set null**; baris dipertahankan |
| `public.educational_contents` | Konten edukasi | `reviewed_by -> auth.users` **set null**; bukan data pengguna |

RPC `private.submit_screening` menulis sesi + jawaban + hasil secara atomik;
tidak menambah tabel baru.

## 2. Konsistensi alur penghapusan akun

Alur saat ini (tidak ada cron/auto-delete):

1. Pengguna mengajukan dari Profil: reautentikasi segar + frasa `HAPUS AKUN`.
2. Backend menulis `admin_audit_logs` **sebelum** operasi (fail closed), lalu
   membuat `account_deletion_requests` status `pending`.
3. Super_admin menyetujui/menolak. Approve memanggil Auth Admin `deleteUser`.
4. Cascade menghapus seluruh baris yang terhubung ke `auth.users`
   (profil, role, age band, consent, sesi/jawaban/hasil/penjelasan, TTD).
5. Baris yang **dipertahankan**: `admin_audit_logs` (aktor menjadi null) dan
   `account_deletion_requests` (`user_id` menjadi null). `educational_contents`
   `reviewed_by` menjadi null.
6. Idempotent/rekonsiliasi: approve pada `completed` = no-op; `deleteUser`
   "not found" dianggap sukses; bila Auth sukses tetapi update status gagal,
   status `approved` + aksi `reconcile`.

Temuan/risiko:

- **Consent ikut terhapus** karena cascade. Bila institusi memerlukan bukti
  persetujuan setelah penghapusan, perlu keputusan retensi/anonimisasi consent
  (mis. hash/opaque evidence). Belum diubah.
- **Cascade belum diuji end-to-end di Postgres nyata.** Deklarasi FK sudah
  benar dan mock runtime mensimulasikan sebagian; verifikasi dengan akun uji di
  staging masih diperlukan sebelum rilis.
- **Backup/PITR tidak ikut terhapus.** Salinan historis tetap ada sampai masa
  simpan provider berakhir; restore dapat memunculkan kembali data yang sudah
  dihapus. Lihat `docs/BACKUP_RECOVERY.md`.
- Tidak ada penghapusan otomatis untuk draft/akun tidak aktif.

## 3. Data yang perlu dipertahankan (audit/operasional)

- `admin_audit_logs`: bukti akses/operasi; tanpa nama/email/jawaban/Hb.
- `account_deletion_requests`: bukti proses (status, waktu, `reason_code`),
  tanpa identitas setelah `user_id` null.
- `consent_notices`: teks/versi notis yang pernah berlaku.
- `educational_contents`: konten editorial dan reviewer (bukan data pengguna).

## 4. Usulan retensi (BELUM DISETUJUI)

Angka berikut hanya opsi awal dari `docs/PENDING_DECISIONS.md`; jangan dianggap
kebijakan aktif:

| Data | Opsi |
|---|---|
| Draft skrining terbengkalai | 30 hari |
| Sesi submitted + hasil + penjelasan | 24 bulan atau sampai hapus akun |
| Consent records | selama akun aktif + 12-24 bulan |
| Age band | selama akun aktif (cascade) |
| Permintaan penghapusan | 12-24 bulan setelah selesai/dibatalkan |
| Audit log | 12-24 bulan |
| Backup | ikuti setting provider; verifikasi periode & restore |

Mekanisme yang disarankan (belum dibuat): konfigurasi retensi di server (bukan
tabel baru tanpa kebutuhan) + job cleanup manual terjadwal. **Jangan membuat
cron/auto-delete sebelum kebijakan disahkan.**

## 5. Keputusan yang menunggu pemilik sistem

1. Periode retensi final per jenis data (termasuk draft dan audit).
2. Apakah bukti consent harus dipertahankan setelah akun dihapus.
3. Masa simpan backup/PITR dan prosedur re-apply penghapusan setelah restore.
4. Apakah perlu masa tenggang pembatalan sebelum eksekusi hapus.
5. Siapa yang berwenang menyetujui purge dan bagaimana auditnya.

Referensi: `docs/PENDING_DECISIONS.md`, `docs/BACKUP_RECOVERY.md`,
`docs/SECURITY.md` §8.