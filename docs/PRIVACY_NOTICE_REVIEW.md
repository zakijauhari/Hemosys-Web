# Privacy Notice v2 — Review & Integrasi

Status: **RELEASE CANDIDATE V2** — disiapkan untuk diaktifkan oleh migrasi 0015;
belum di-merge/deploy ke Production. Tidak ada klaim kepatuhan UU PDP.

## Keputusan yang tersedia
- Pemilik proyek memutuskan menggunakan Privacy Notice V2 yang sudah disiapkan.
- Persetujuan dipisah per purpose: `service`, `health_data`, `ai_explanation`.
- `service` + `health_data` wajib dan fail-closed; `ai_explanation` opsional,
  terpisah, dan dapat ditarik.
- AI tetap OFF; penjelasan hasil memakai jalur deterministik.
- Migrasi 0015 mengaktifkan v2 dan menonaktifkan notice lama tanpa menghapus
  notice lama atau `consent_records`.
- Consent lama (versi draft) tidak dianggap sebagai persetujuan untuk v2;
  pengguna diminta menyetujui notice aktif yang baru.

## Versi yang disiapkan
- Versi baru: **`sirani-privacy-2026-12-v2`**
- Judul notice: **Kebijakan Privasi SIRANI (v2)**
- Teks halaman: `src/pages/PrivacyPage.tsx`
- Versi frontend: `src/features/privacy/constants.ts`
  (`PRIVACY_NOTICE_VERSION`)
- Versi lama tetap tersimpan sebagai histori: `sirani-privacy-2026-12-draft`

## Isi notice v2
1. Identitas pengelola dan tujuan SIRANI; informasi identitas/alamat/kontak yang
   belum tersedia dinyatakan jujur sebagai belum tersedia, bukan placeholder.
2. Kategori data: akun, profil/kelompok usia, 30 jawaban V2, hasil Rule Engine,
   riwayat, jadwal/log TTD, persetujuan/audit, dan permintaan penghapusan.
3. Tujuan penggunaan per kategori.
4. Pihak ketiga: Supabase (Auth + PostgreSQL, region Production
   `ap-southeast-1`), Cloudflare (Pages/Functions), dan TokenHarbor (AI; OFF).
5. Persetujuan wajib: `service` + `health_data`.
6. Persetujuan AI opsional: `ai_explanation` (terpisah, dapat ditarik).
7. Pemrosesan AI: deterministik saat ini; AI OFF; data minimum bila diaktifkan.
8. Hak pengguna: akses, koreksi kelompok usia, penarikan consent AI, dan
   penghapusan akun.
9. Keamanan/retensi: RLS, verifikasi kepemilikan/role, secret server-only;
   retensi resmi dan backup/PITR belum ditetapkan.
10. Anak/orang tua/wali: mekanisme persetujuan wali belum diimplementasikan.
11. Kontak pengelola/pengaduan: belum tersedia pada versi ini.
12. Batasan: hasil skrining bukan diagnosis; tanpa skor/kategori risiko.

## Placeholder internal
Tidak ada `[PERLU KEPUTUSAN PEMILIK]` atau label draft internal yang ditampilkan
ke pengguna. Informasi yang belum tersedia dinyatakan sebagai **belum tersedia
atau belum ditetapkan**. Identitas, alamat, kontak, retensi, prosedur wali, dan
kebijakan lain tidak diisi tanpa sumber resmi.

## Integrasi consent
- Backend memilih notice aktif (`getActiveNotice`); gate consent wajib
  membandingkan `notice_version` dengan versi aktif.
- Setelah migrasi 0015, notice aktif adalah v2; consent lama tidak memenuhi gate
  dan pengguna diminta consent ulang.
- `/consent` menampilkan pemberitahuan bila consent tersimpan masih versi lama.
- `POST /api/screenings/v2` dan endpoint penjelasan AI tetap fail-closed bila
  consent wajib/AI tidak sesuai; tidak ada bypass.
- Riwayat `consent_records` tidak dihapus.

## Migrasi 0015
`supabase/migrations/20261214090015_privacy_notice_v2.sql`

- Menambahkan notice v2 bila belum ada; memperbarui judul/URL pada konflik.
- Menonaktifkan seluruh notice lain yang aktif, lalu mengaktifkan v2.
- Mempertahankan semua baris notice lama dan seluruh `consent_records`.
- Idempotent: dapat dijalankan ulang tanpa mengubah histori.
- Atomik: bila verifikasi gagal (bukan tepat satu notice aktif, v2 tidak aktif,
  atau notice lain masih aktif), transaksi rollback.
- Tidak menghapus tabel/kolom/data.

## Urutan rilis Production
1. Terapkan migrasi 0015 pada Production (dengan persetujuan pemilik).
2. Deploy kode yang memuat `PRIVACY_NOTICE_VERSION` v2 dan Privacy/Consent V2.
3. Verifikasi `/privacy` dan `/consent` menampilkan v2; login ulang/consent
   ulang sesuai notice aktif.
4. Uji submit skrining dan penjelasan AI; pastikan AI tetap deterministik/OFF.
5. Bila migrasi gagal, jangan deploy; transaksi sudah rollback.

## Informasi yang belum tersedia (tidak boleh dikarang)
- Identitas resmi pengelola, alamat, dan kontak pengaduan.
- Masa retensi final per jenis data, backup/PITR, dan masa simpan cadangan.
- Prosedur persetujuan orang tua/wali, peran sekolah/tenaga kesehatan, dan dasar
  pemrosesan data anak.
- Mekanisme penarikan consent wajib dan dampaknya pada data tersimpan.
- Lokasi/retensi/DPA TokenHarbor sebelum AI diaktifkan.