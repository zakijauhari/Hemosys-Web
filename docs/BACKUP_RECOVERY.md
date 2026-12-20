# SIRANI - Backup & Recovery (Stage 7.5)

Status: **audit saja**. Tidak ada backup/restore yang dijalankan, tidak ada
konfigurasi provider yang diubah, dan belum ada bukti bahwa backup/PITR aktif
atau pernah diuji. Jangan mengklaim backup production berfungsi sebelum
diverifikasi di Dashboard dan diuji restore ke lingkungan terpisah.

## 1. Kemampuan Supabase (perlu verifikasi paket)

Semua bergantung pada paket proyek dan pengaturan provider. Periksa manual di
Supabase Dashboard:

1. **Database > Backups**: apakah backup otomatis tersedia, frekuensinya, dan
   berapa lama disimpan.
2. **Point-in-Time Recovery (PITR)**: apakah add-on aktif untuk proyek. PITR
   biasanya merupakan fitur berbayar; jangan mengasumsikan tersedia.
3. **Storage/Realtime**: proyek ini tidak memakai Storage untuk data pengguna,
   jadi fokus backup ada pada database.
4. Catat RPO/RTO yang realistis berdasarkan konfigurasi tersebut.

Di repo ini **tidak ada bukti** backup otomatis atau PITR telah dikonfigurasi.
Perlakukan RPO/RTO sebagai **belum ditetapkan**.

### Status verifikasi Production (`SIRANI-production`, ref `uwciwodqovcwqcfxpokw`)
Belum diverifikasi dari repo/CLI (tidak ada akses Dashboard pada sesi ini).
Langkah verifikasi wajib sebelum go-live:
1. Buka Supabase Dashboard proyek `SIRANI-production` → Database → Backups.
2. Catat: backup otomatis aktif/tidak, frekuensi, retensi; PITR aktif/tidak
   (fitur berbayar — jangan diasumsikan).
3. Lakukan uji restore ke proyek Supabase terpisah (bukan production) dengan
   prosedur §3 dan catat hasil + RPO/RTO aktual.
4. Simpan bukti (tanggal, versi migration saat backup, hasil restore) di luar repo.

## 2. Backup manual (prosedur, belum dijalankan)

Prasyarat: kredensial database (connection string) disimpan sebagai secret di
tempat aman, **bukan** di repo/`.env` yang dibaca Vite. Jangan mencetak
connection string ke log.

Opsi yang dapat dipertimbangkan (pilih satu, sesuaikan dengan dokumentasi
Supabase terbaru):

- Supabase CLI: `supabase db dump --db-url "<connection>" -f backup.sql`
  (schema dan/atau data sesuai flag).
- `pg_dump` langsung ke connection string database (bukan pooler transaksi
  bila dump membutuhkan sesi panjang), dengan `--no-owner --no-privileges`
  sesuai kebutuhan.
- Simpan hasil di lokasi terenkripsi dengan kontrol akses; catat waktu, versi
  migration, dan checksum.

Yang perlu dipastikan sebelum backup dianggap sah:

- Skema `public` + data + grant/RLS ikut tersimpan.
- Tabel `auth.users`/data Auth tercakup sesuai kemampuan tool; jika tidak,
  dokumentasikan bahwa restore Auth butuh langkah terpisah.
- Backup diuji restore (bukan hanya dibuat).

**Jangan menjalankan backup yang membebani database production tanpa
persetujuan/penjadwalan.**

## 3. Restore ke lingkungan terpisah

1. Siapkan proyek Supabase baru/terpisah (bukan staging/production aktif).
2. Terapkan migration `0001`-`0014` dari repo (atau sesuai versi saat backup diambil).
3. Restore dump data ke proyek terpisah.
4. Verifikasi: jumlah baris per tabel, RLS/grant, fungsi `private.*`, dan
   tidak ada akses lintas pengguna.
5. Jalankan smoke test aplikasi (auth, skrining, consent, TTD, admin) pada
   lingkungan tersebut.
6. Catat hasil, waktu, dan penyimpangan.

## 4. Checklist operasional sebelum migrasi Production

Verifikasi berurutan; tandai bukti (tanggal, screenshot/log) di luar repo:
- [ ] Cek Supabase Dashboard `SIRANI-production` → Database → Backups: backup
      terakhir ada, status sukses, waktu selesai, dan retensi.
- [ ] Cek PITR: aktif/tidak; jika aktif catat jendela pemulihan (RPO) dan
      pastikan tidak ada asumsi tanpa bukti.
- [ ] Ambil backup manual sebelum migrasi (schema + data) atau konfirmasi backup
      otomatis terbaru < 24 jam dan tidak ada perubahan skema/data sejak itu.
- [ ] Catat versi migration saat backup (`0001`–`0013` di Production saat ini;
      `0014` masih pending).
- [ ] Siapkan proyek Supabase terpisah untuk uji restore (bukan Production).
- [ ] Restore backup ke proyek terpisah; terapkan migration yang sama bila perlu.
- [ ] Verifikasi hasil restore: jumlah baris tabel inti (`profiles`,
      `screening_sessions`, `screening_answers`, `screening_results`,
      `consent_records`, `consent_notices`, `user_roles`), RLS aktif, policy,
      grant `service_role`, fungsi `private.*`/`public.submit_screening_v2`, dan
      tidak ada akses lintas pengguna (uji dengan dua akun).
- [ ] Jalankan smoke test aplikasi pada proyek hasil restore.
- [ ] Tetapkan RPO/RTO realistis: tanpa PITR + backup harian → RPO hingga 24 jam;
      dengan PITR → sesuai jendela PITR. RTO bergantung waktu restore +
      redeploy; catat angka terukur setelah drill.
- [ ] Simpan bukti drill backup/restore; perbarui dokumen ini bila angka RPO/RTO
      berubah.

**Status saat ini:** belum ada bukti backup/PITR `SIRANI-production` diverifikasi
dari repo/CLI. Jangan mengklaim backup aktif atau RPO/RTO tertentu sebelum
checklist di atas dijalankan.

Jangan menimpa staging/production dengan restore tanpa persetujuan eksplisit.

## 4. Setelah restore: penghapusan harus dihormati

Backup/PITR dapat memunculkan kembali akun yang sudah dihapus. Prosedur restore
harus:

- Mengidentifikasi `account_deletion_requests` berstatus `completed`.
- Memastikan akun/data terkait tidak dipulihkan, atau menghapusnya lagi
  segera setelah restore.
- Mencatat tindakan pada audit operasional.

## 5. Risiko dan ketergantungan

- **Ketergantungan provider**: ketersediaan, retensi, dan biaya backup/PITR
  diatur Supabase; tidak ada salinan independen.
- **RPO/RTO belum ditetapkan**; data yang hilang bisa lebih besar dari yang
  diasumsikan.
- **Belum ada uji restore**; backup yang tidak pernah diuji belum terbukti.
- **Auth vs database**: restore database tidak otomatis memulihkan status Auth
  jika tabel `auth` tidak tercakup atau berbeda.
- **Penghapusan akun** tidak menghapus backup historis.
- **Akses ke backup** adalah akses ke data sensitif; batasi dan audit.

## 6. Checklist sebelum rilis

- [ ] Paket & fitur backup/PITR dikonfirmasi di Dashboard.
- [ ] RPO/RTO disetujui pemilik sistem.
- [ ] Backup manual terjadwal dan tersimpan terenkripsi.
- [ ] Restore ke proyek terpisah berhasil + diverifikasi.
- [ ] Prosedur re-apply penghapusan setelah restore diuji.
- [ ] Kontak penanggung jawab backup/restore ditetapkan.