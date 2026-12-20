# SIRANI Stage 2 — Privacy Notice V2 & Consent V2 Readiness

Tanggal: 2026-12-20 · Branch: `feat/landing-privacy-v2` · Basis: `master` `616f140`
Status: **release candidate lokal**, belum di-commit/merge/deploy; DB Production
belum diubah dan AI tetap OFF.

## 1. Tahap 1 yang sudah live
Landing Page V2, penghapusan badge "Pratinjau" di header/dashboard, dan perbaikan
narasi hasil skrining sudah ada di `master`/Production. Tahap ini tidak mengubah
30 pertanyaan, Rule Engine V2, atau halaman Privacy/Consent yang sudah live.

## 2. Privacy Notice V2
- Versi: `sirani-privacy-2026-12-v2`; judul "Kebijakan Privasi SIRANI (v2)".
- `PrivacyPage.tsx` tidak lagi menampilkan placeholder internal atau label
  `DRAFT / READY FOR REVIEW`.
- Informasi yang belum tersedia dinyatakan jujur sebagai **belum tersedia/belum
  ditetapkan**: identitas/alamat/kontak pengelola, retensi/backup, prosedur wali,
  penarikan consent wajib, dan DPA TokenHarbor.
- Isi tetap memuat data yang diproses, tujuan, pihak ketiga, hak pengguna, consent
  wajib/opsional, AI OFF, dan batasan bukan diagnosis.
- Tidak ada identitas, kontak, retensi, atau prosedur hukum yang dikarang.

## 3. Consent V2
- `PRIVACY_NOTICE_VERSION` = `sirani-privacy-2026-12-v2`.
- Backend memakai notice aktif; consent wajib `service` + `health_data` dan
  consent AI `ai_explanation` tetap terpisah/opsional.
- Setelah aktivasi v2, consent lama pada versi draft tidak memenuhi gate; pengguna
  diminta membaca dan menyetujui v2.
- Riwayat `consent_records` dan notice lama tetap tersimpan.
- Tidak ada bypass pada submit skrining maupun penjelasan AI; AI tetap OFF.

## 4. Migrasi 0015
`supabase/migrations/20261214090015_privacy_notice_v2.sql`
- Additif: hanya menambah/mengaktifkan baris notice; tidak menghapus tabel,
  kolom, notice lama, atau histori consent.
- Insert v2 (idempotent), nonaktifkan notice lain yang aktif, aktifkan v2.
- Verifikasi: tepat satu notice aktif, v2 aktif, notice lain non-aktif.
- Atomik: kegagalan verifikasi membatalkan seluruh transaksi.
- Aman dijalankan pada Production saat ini (draft aktif, v2 belum ada) dan aman
  dijalankan ulang.

## 5. Koordinasi rilis
1. Terapkan migrasi 0015 pada Production setelah persetujuan.
2. Deploy kode Privacy/Consent V2 yang memuat `PRIVACY_NOTICE_VERSION` v2.
3. Verifikasi `/privacy`, `/consent`, consent ulang, submit skrining, dan
   penjelasan AI deterministik.
4. Jangan deploy halaman v2 tanpa migrasi 0015, atau sebaliknya.

## 6. Validasi
- `npm run test`: **50 files, 395 tests PASS**
- `npm run typecheck`: **exit 0**
- `npm run build`: **OK**
- `npm run check:db`: **PASS** (migrasi 0001–0015 + RLS; verifikasi aktivasi v2)
- Uji PGlite tambahan: migrasi 0015 dijalankan dua kali; tetap tepat satu notice
  aktif (v2), draft non-aktif, dan 2 `consent_records` lama tetap utuh.

## 7. File yang berubah/disiapkan
- `src/pages/PrivacyPage.tsx`
- `src/pages/ConsentPage.tsx`
- `src/features/privacy/constants.ts`
- `supabase/migrations/20261214090015_privacy_notice_v2.sql`
- `tests/unit/privacy-page.test.tsx`
- `tests/unit/consent-page.test.tsx`
- `docs/PRIVACY_NOTICE_REVIEW.md`
- `docs/PRODUCTION_READINESS.md`
- `docs/PENDING_DECISIONS.md`

## 8. Informasi yang masih belum tersedia
- Identitas resmi pengelola, alamat, dan kontak pengaduan.
- Retensi final, backup/PITR, dan masa simpan cadangan.
- Persetujuan orang tua/wali, peran sekolah/tenaga kesehatan, dan dasar
  pemrosesan data anak.
- Penarikan consent wajib dan dampaknya pada data tersimpan.
- Lokasi/retensi/DPA TokenHarbor (AI tetap OFF).

Informasi di atas bukan ketergantungan teknis rilis, tetapi tetap menjadi
keterbatasan notice yang harus diperbarui saat datanya tersedia.

## 9. Risiko rilis
- Aktivasi v2 memaksa pengguna lama consent ulang.
- Deploy yang tidak berpasangan dengan migrasi 0015 menimbulkan mismatch versi
  `/privacy` vs `/consent`.
- Notice aktif masih menyatakan beberapa informasi belum tersedia; jangan
  mengklaimnya sebagai final/patuh hukum.
- Production belum diuji dengan migrasi 0015 sampai persetujuan diberikan.