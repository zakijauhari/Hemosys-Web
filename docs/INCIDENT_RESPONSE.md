# SIRANI - Incident Response (Stage 7.5)

Status: **prosedur draft**. Belum ada monitoring/on-call production yang aktif;
deteksi saat ini bergantung pada laporan pengguna, pemeriksaan dashboard, dan
log manual. Jangan mengklaim prosedur ini sudah diuji.

## 1. Peran dan eskalasi (isi sebelum peluncuran)

| Peran | Tanggung jawab | Kontak |
|---|---|---|
| Incident lead | Koordinasi, keputusan containment | _belum ditetapkan_ |
| Pemilik sistem | Persetujuan tindakan berisiko | _belum ditetapkan_ |
| Penanggung jawab privasi/hukum | Penilaian kewajiban notifikasi | _belum ditetapkan_ |
| Teknis (Supabase/Cloudflare) | Akses provider, rotasi secret | _belum ditetapkan_ |
| Penanggung jawab klinis | Dampak konten/hasil | _belum ditetapkan_ |

Severity:

- **S1**: dugaan kebocoran data kesehatan/akun massal, secret production bocor,
  database tidak dapat dipulihkan.
- **S2**: akses akun tidak sah terbatas, gangguan layanan luas, kehilangan data
  terbatas.
- **S3**: gangguan terbatas (email/AI gagal) dengan fallback aman.

Prinsip: utamakan keselamatan data, hentikan penyebaran, jangan menghapus bukti,
dan jangan menyalin data sensitif ke kanal tidak aman.

## 2. Dugaan kebocoran data

**Deteksi**: laporan pengguna, akses abnormal di dashboard/log, perubahan data
tak terduga, atau temuan dependensi.

**Containment**:
1. Catat waktu, sumber laporan, dan cakupan awal (tanpa menyalin data korban).
2. Bila perlu, nonaktifkan akun/endpoint terkait atau putar kredensial terlibat.
3. Pastikan RLS/grant tidak berubah tanpa sengaja; periksa role/admin.
4. Jangan menghapus log/baris yang mungkin menjadi bukti.

**Pemulihan**: perbaiki akar masalah, rotasi secret bila relevan, verifikasi
akses, lalu pantau.

**Pencatatan**: waktu, vektor, data/akun terdampak (agregat), tindakan, dan
keputusan. **Eskalasi** ke pemilik sistem + privasi/hukum untuk penilaian
kewajiban notifikasi.

## 3. Akses akun tidak sah

1. Identifikasi akun dan sesi yang mencurigakan.
2. Revoke sesi/rotasi kredensial lewat Supabase Auth; pertimbangkan reset
   kata sandi paksa.
3. Periksa `admin_audit_logs` dan `account_deletion_requests` untuk tindakan
   yang tidak sah.
4. Beri tahu pemilik akun melalui kanal resmi; jangan menyertakan token.
5. Bila melibatkan admin/super_admin, tinjau `user_roles` dan audit akses.

## 4. Kebocoran secret/API key

1. **Rotasi segera** key yang terlibat (Supabase service-role, TokenHarbor,
   kredensial SMTP) di provider.
2. Perbarui secret di Cloudflare/Supabase; jangan menaruhnya di repo/chat.
3. Periksa penggunaan tidak sah pada log provider dan kuota.
4. Invalidasi sesi/token bila perlu; verifikasi ulang deployment.
5. Catat waktu rotasi dan cakupan dampak.

Ingat: service-role bypass RLS; anggap kebocoran service-role sebagai S1.

## 5. Gangguan database (Supabase)

1. Cek status provider dan Dashboard (konektivitas, kuota, error rate).
2. Pastikan aplikasi menampilkan error aman, bukan detail internal.
3. Bila gangguan berkepanjangan, aktifkan komunikasi status ke pengguna.
4. Setelah pulih, verifikasi integritas data dan jalankan smoke test.
5. Bila ada kehilangan data, ikuti prosedur restore (`docs/BACKUP_RECOVERY.md`)
   dan re-apply penghapusan akun yang sudah `completed`.

## 6. Gangguan layanan AI

1. AI bersifat opsional; aplikasi harus tetap memberi penjelasan deterministik.
2. Periksa konfigurasi `TOKENHARBOR_*`, privacy gate, dan log metadata
   (`ai_explanation`: status/model/durasi, tanpa prompt/data kesehatan).
3. Bila provider bermasalah, biarkan fallback aktif; jangan memaksa AI.
4. Jangan mengaktifkan AI untuk data kesehatan nyata tanpa persetujuan.

## 7. Kesalahan pemrosesan atau kehilangan data

1. Hentikan operasi yang berpotensi memperburuk (nonaktifkan endpoint/job).
2. Identifikasi cakupan (tabel/waktu) dari audit dan backup.
3. Pulihkan dari backup/PITR ke lingkungan terpisah bila memungkinkan; jangan
   menimpa production tanpa persetujuan.
4. Verifikasi hasil rule engine tidak berubah akibat pemulihan yang salah.
5. Catat penyebab, dampak, dan tindakan pencegahan.

## 8. Pencatatan dan bukti

- Simpan log provider/aplikasi yang relevan; jangan menambah PII ke log.
- Jangan mem-paste isi data kesehatan/token ke tiket/chat.
- Catat kronologi (UTC + WIB), keputusan, dan pihak yang menyetujui.
- Setelah insiden: lakukan post-mortem tanpa menyalahkan individu dan tindak
  lanjut perbaikan.

## 9. Keterbatasan saat ini

- Tidak ada alert otomatis, on-call, atau integrasi monitoring berbayar.
- `/api/health` hanya liveness; tidak memeriksa database/Auth.
- Prosedur ini belum diuji melalui simulasi/tabletop.
- Kontak dan SLA notifikasi belum ditetapkan; ikuti tinjauan hukum.