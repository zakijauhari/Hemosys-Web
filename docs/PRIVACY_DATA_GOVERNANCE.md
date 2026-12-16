# SIRANI — Tata Kelola Privasi dan Data (Stage 7.2)

Status: **draft teknis**. Dokumen ini menjelaskan implementasi yang ada dan
yang belum ada. Bukan klaim kepatuhan UU PDP atau aturan lain; tinjauan
institusi/hukum masih diperlukan.

## 1. Ringkasan

- Persetujuan dipisah per tujuan: `service`, `health_data`, dan (belum aktif)
  `ai_explanation`.
- Persetujuan wajib sebelum data kesehatan diproses di `POST /api/screenings`.
- Keputusan consent selalu dibaca server dari `consent_records`; body request
  tidak dapat mengklaim persetujuan.
- Penjelasan hasil memakai rule engine deterministik; AI generatif nonaktif
  dan privacy gate default menolak.
- Persetujuan wali untuk usia 12–15 tahun **belum tersedia**.

## 2. Inventori data

| Data | Tabel | Diproses | Dipakai untuk |
|---|---|---|---|
| Email, nama tampilan | `auth.users`, `public.profiles` | Ya | Akun, tampilan |
| Kelompok usia | `public.profile_age_bands` | Ya (deklarasi mandiri) | Konteks, penentuan kewajiban wali |
| Jawaban skrining | `public.screening_answers` | Setelah consent | Evaluasi rule engine |
| Hasil skrining | `public.screening_results` | Setelah consent | Riwayat, penjelasan |
| Penjelasan | `public.screening_explanations` | Setelah consent | Tampilan pengguna |
| Jadwal/log TTD | `public.ttd_*` | Ya (belum di-gate consent) | Checklist pengguna |
| Catatan consent | `public.consent_records` | Ya | Bukti persetujuan |
| Permintaan & audit hapus | `public.account_deletion_requests`, `admin_audit_logs` | Ya | Operasional, audit |

## 3. Alur consent

1. Pengguna membuat akun dan diarahkan ke `/consent`.
2. Halaman memuat `GET /api/account/consent` (notis aktif, kelompok usia,
   catatan terbaru per tujuan).
3. Pengguna memilih kelompok usia (jika belum ada), mencentang persetujuan
   layanan dan data kesehatan, lalu mengirim `POST /api/account/consent`.
4. Server memvalidasi: notis aktif & versinya cocok, booleans wajib `true`,
   kelompok usia tersedia, tidak ada field tak dikenal. Server menulis baris
   `granted` untuk tujuan `service` dan `health_data` dengan `actor_type='self'`
   dan `consent_method='digital'`.
5. `POST /api/screenings` memanggil `hasGrantedHealthConsent`: fail-closed bila
   tidak ada notis aktif atau salah satu tujuan belum `granted`.

Catatan: halaman `/consent` tidak menggantikan consent wali. Untuk usia
`12_15` dan `under_12`, pengguna diminta mengakui bahwa persetujuan wali masih
diperlukan; pengakuan itu bukan persetujuan wali.

## 4. Minimalisasi data ke AI

- Server hanya menerima allowlist key: `findings`, `hbStatus`, `followUp`,
  `ageBand` (`functions/api/ai/_lib/input.ts`). `name`, `email`, `userId`, dan
  `rawAnswers` ditolak validator.
- Prompt yang dibangun hanya memuat temuan terlabel, status Hb, langkah
  lanjutan, dan kelompok usia; tidak ada identitas langsung
  (`functions/api/ai/_lib/prompt.ts`, diuji di `tests/unit/ai-prompt.test.ts`).
- Privacy gate default `() => false` (`functions/api/screenings/[id]/explanation.ts`);
  kegagalan provider jatuh ke penjelasan deterministik.
- Persetujuan AI terpisah belum diaktifkan; jangan mengaktifkan untuk data
  kesehatan nyata tanpa persetujuan dan tinjauan.

## 5. Retensi dan penghapusan

- Retensi resmi dan masa simpan cadangan **belum ditetapkan**. Default saat ini:
  data bertahan selama akun aktif; penghapusan akun menghapus data terkait
  lewat cascade `auth.users`.
- Permintaan hapus akun: dari Profil, butuh reautentikasi segar dan frasa
  `HAPUS AKUN`; diproses manual/super_admin. Backup/PITR dapat menyimpan salinan
  sampai masa simpan provider berakhir.
- Cadangan dan masa simpan provider harus dikonfirmasi sebelum peluncuran.

## 6. Yang belum ada (jangan diklaim selesai)

- Verifikasi dan alur persetujuan wali 12–15 tahun.
- Penarikan (withdrawal) consent dan efeknya pada data yang sudah ada.
- Consent AI (`ai_explanation`) dan pengaktifan provider.
- Kebijakan retensi, jadwal purge, dan penghapusan cadangan yang teruji.
- Kontak pengelola, mekanisme pengaduan, dan tinjauan hukum atas teks notis.
- Gating consent untuk TTD dan riwayat skrining (kini hanya `POST /api/screenings`).
- Rate limit dan monitoring akses data.

## 7. Sinkronisasi versi notis

`PRIVACY_NOTICE_VERSION` di `src/features/privacy/constants.ts` harus sama
dengan `consent_notices.version` yang di-seed migrasi
`20261214090011_privacy_consent.sql`. Mengganti teks wajib menaikkan versi di
keduanya agar consent lama tidak dianggap berlaku untuk notis baru.

## 8. Peta file

- `supabase/migrations/20261214090011_privacy_consent.sql`
- `functions/api/account/_lib/consent.ts`, `functions/api/account/consent.ts`
- `functions/api/screenings/index.ts` (gate consent)
- `src/features/privacy/constants.ts`, `src/features/consent/api.ts`
- `src/pages/PrivacyPage.tsx`, `src/pages/ConsentPage.tsx`
- `docs/PENDING_DECISIONS.md`, `docs/SECURITY.md`