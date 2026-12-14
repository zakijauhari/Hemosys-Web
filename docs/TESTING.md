# HEMOSYS — Testing Strategy

**Versi:** 1.0-draft

## 1. Tujuan

Memastikan aplikasi berfungsi, aturan deterministik, output AI terkendali, data terlindungi, dan kapasitas awal sesuai target pengujian.

## 2. Functional Testing

### Auth
- Registrasi dan login valid.
- Password reset.
- Session expiry/logout.
- Consent flow tersimpan dengan versi notice.
- Pengguna belum memenuhi persyaratan consent tidak dapat mengakses fitur yang mensyaratkannya.
- Age band: deklarasi `under_12`/`12_15`/`16_17`/`18_plus` tersimpan lewat backend; client tidak dapat menulis langsung; tidak ada pemblokiran fitur sebelum kebijakan disetujui.
- Penghapusan akun: pengajuan butuh reautentikasi segar + frasa `HAPUS AKUN`; satu permintaan pending; pembatalan berfungsi; tidak ada auto-delete.

### Kuesioner
- Semua 20 pertanyaan tampil sesuai sumber.
- Urutan, redaksi, dan opsi tidak berubah.
- Q19 dan Q20 opsional sesuai petunjuk.
- Validasi usia, angka Hb, tanggal, berat, tinggi, dan LILA.
- Draft/submit dan pencegahan double submit.
- Riwayat hanya terlihat pemilik.

### Hasil
- Hasil rule engine tampil meskipun AI gagal.
- Data Hb terpisah dari faktor kuesioner.
- Tidak ada wording diagnosis.
- Temuan dapat ditelusuri ke nomor pertanyaan.

### TTD
- Pengaturan jadwal.
- Catat checklist.
- Riwayat dan ringkasan konsisten.
- Tidak ada instruksi menggandakan konsumsi.
- Jadwal sesuai konfigurasi/pedoman yang telah disahkan.

### Admin
- Statistik agregat.
- Filter dan pagination.
- Detail respons sesuai role.
- Ekspor CSV/XLSX konsisten.
- Audit log tercipta untuk akses dan ekspor.
- Daftar permintaan penghapusan hanya untuk super_admin; admin biasa 403.
- Approve/reject/reconcile: self-approval ditolak; audit tertulis sebelum operasi; audit gagal = operasi batal; approve ulang idempotent; rekonsiliasi saat status `approved` macet.

## 3. Rule Engine Unit Tests

Gunakan test table/data-driven. Minimum:
- Q4 `often` menghasilkan flag kelelahan sering.
- Q5 `often` menghasilkan flag lemas/kurang tenaga sering.
- Q6 `often` menghasilkan flag pusing/sakit kepala sering.
- Q7 `often` menghasilkan flag sulit konsentrasi sering.
- Q4–Q7 `never` tidak menghasilkan flag keluhan sering.
- Q8 frekuensi rendah menghasilkan flag frekuensi lauk hewani rendah.
- Q9/Q10 tidak menghasilkan diagnosis defisiensi besi.
- Q11 `often` menghasilkan flag melewatkan makan utama.
- Q12 `yes` menghasilkan flag pembatasan makan berlebihan yang dilaporkan.
- Q13 `often` menghasilkan flag kebiasaan teh/kopi berdekatan dengan makan.
- Q2 `not_yet` menonaktifkan interpretasi menstruasi Q14/Q15.
- Q14/Q15 `unknown` tetap unknown.
- Q15 `yes` hanya menjadi laporan lebih banyak/lebih lama, bukan diagnosis perdarahan.
- Q16 `unknown` bukan `no`.
- Inkonsistensi Q16/Q17 memunculkan warning tanpa menimpa jawaban.
- Q18 `no` atau Q19 kosong tidak menjadi Hb normal.
- Q19 nilai/tanggal invalid ditolak.
- Q20 kosong tidak menggagalkan submit.
- Versi ruleset disimpan.

## 4. AI Contract Tests

- AI hanya menjelaskan finding yang diberikan.
- AI tidak dapat menambah finding code.
- AI tidak menyatakan diagnosis.
- AI tidak mengarang Hb.
- AI tidak menyarankan obat/dosis.
- AI tidak mengubah kategori/hasil.
- JSON valid dan sesuai schema.
- Output malformed ditolak.
- Timeout/429/5xx menggunakan fallback.
- Prompt injection tidak mengubah kebijakan.

## 5. Security Tests

- User A tidak dapat membaca sesi User B.
- User A tidak dapat mengubah jawaban User B.
- User biasa tidak dapat mengakses admin API.
- Manipulasi role di request ditolak.
- RLS diuji melalui client dan API.
- Secret tidak muncul di bundle frontend.
- Ekspor tanpa izin ditolak.
- Akses detail dan ekspor tercatat.
- Client tidak dapat insert/update/delete `profile_age_bands`/`account_deletion_requests`.
- Admin/super_admin tidak dapat membaca age band/permintaan hapus lewat PostgREST.
- Pengajuan penghapusan tanpa `auth_time`/`amr` segar ditolak; token dengan `iat` baru saja tidak cukup.
- Persetujuan/penolakan penghapusan hanya super_admin; admin biasa 403.
- Unggah ulang permintaan pending → 409; approve ulang status completed → no-op.
- Simulasi kegagalan Auth/update status: tidak ada kehilangan audit; status `failed`/reconcile sesuai.

## 6. Usability dan Accessibility

- Uji pada ponsel, tablet, desktop.
- Bahasa dipahami target usia dengan pendampingan yang sesuai.
- Ukuran teks, kontras, fokus keyboard, label input, dan pesan error diperiksa.
- Uji coba dengan peserta usia sasaran hanya setelah persetujuan dan prosedur perlindungan yang sesuai.

## 7. Load/Performance Test

Target proyek: 150 akun dan 40 pengguna aktif bersamaan. Jalankan skenario:
- login serentak;
- buka dashboard;
- submit kuesioner;
- simpan hasil;
- minta penjelasan AI;
- buka edukasi;
- catat TTD;
- admin membuka statistik.

Ukur p95 latency, error rate, database connections/limits, provider throttling, dan keberhasilan submit. Uji juga kondisi AI lambat/gagal. Hasil uji harus mencatat konfigurasi, jumlah virtual users, durasi, dan tanggal. Jangan menyatakan target tercapai tanpa laporan pengujian.

## 7a. Local-First Testing dan Batas PGlite

Pengembangan saat ini tidak memakai Supabase Cloud.

| Aspek | PGlite (`npm run check:db`) | Supabase CLI local stack |
|---|---|---|
| SQL/migration/constraint/trigger | Ya, database kosong dari awal | Ya |
| RLS dengan `auth.uid()` | Ya, tetapi `auth.uid()` tiruan | Ya, JWT asli |
| Auth (signup/login/re-auth) | Tidak | Ya |
| PostgREST/GRANT seperti production | Tidak (role disimulasikan) | Ya |
| Auth Admin API (deleteUser) | Tidak | Ya |
| Storage/Realtime/Edge Functions | Tidak | Ya |
| Kebutuhan Docker | Tidak | Ya (kecuali runtime kompatibel) |
| Resource | Ringan (WASM) | Berat (beberapa kontainer, RAM/disk) |

Kesimpulan: Supabase CLI local stack berguna nanti untuk menguji Auth/JWT/
PostgREST/Auth Admin API secara integrasi. **Belum diwajibkan sekarang** dan
Docker bukan prasyarat pengembangan. Alternatif tanpa Docker: PGlite + Vitest
(mock client) sampai proyek Supabase khusus pengujian tersedia. Detail dan
konfigurasi environment: `docs/ENVIRONMENTS.md`.

Unit test backend memakai mock `SupabaseClient`; mock hanya untuk pengujian dan
tidak menggantikan implementasi final.

## 7b. Runtime lokal dan integrasi (Stage 3.5)

Prasyarat: `npm install` dan `npm run build` (Wrangler 4.86.0, Node >=20.3).
Detail arsitektur/port ada di `docs/ENVIRONMENTS.md`.

- `npm run test:runtime`: menjalankan Wrangler Pages dev (Functions asli) di
  port terpisah + mock Supabase ephemeral, lalu 27 pemeriksaan HTTP otomatis:
  routing statis, 401 tanpa token, age band GET/PUT (valid/invalid), alur
  deletion request/duplikat/cancel, otorisasi admin vs super_admin, audit,
  approve idempotent, reconcile no-op, body rusak, dan JSON 404 untuk rute API
  tak dikenal. Proses yang dibuat script selalu dimatikan; server manual tidak
  diganggu.
- Integrasi browser: Vite di `127.0.0.1:5173` mem-proxy `/api` ke Wrangler
  `:8788`; GET/PUT age band dan 404 API diuji dari origin frontend. Error
  console yang tersisa hanya status HTTP yang memang diharapkan.
- Batas: mock tidak memverifikasi signature JWT dan hanya subset Auth/
  PostgREST/Auth Admin API. Hasil lokal **bukan** bukti Supabase produksi.

### 7c. Frontend shell (Stage 4.1)

- Route `/`, `/login`, `/register`, `/dashboard`, `/profile`, `/education`, dan
  route 404 diuji langsung dari Vite pada viewport desktop (1280x900) dan
  mobile (390x844). Semua tampil dengan judul halaman dan heading utama;
  tidak ada overflow horizontal, error console, atau request Supabase/API.
- Menu navigasi publik dan aplikasi dapat dibuka/ditutup pada viewport mobile.
  Form login/registrasi dinonaktifkan dan tidak mengirim data. Skip link,
  label input, serta heading utama tersedia.
- Build produksi yang disajikan Wrangler di `:8788` juga mengembalikan
  `200` untuk semua route langsung di atas (Pages SPA fallback berfungsi).
- Batas: ini hanya verifikasi shell. Auth, kuesioner, data pengguna, dan alur
  skrining belum diuji karena belum diimplementasikan.

## 8. Regression dan Release Gate

Setiap perubahan questionnaire mapping, ruleset, prompt, RLS, atau schema harus memicu regression test. Rilis publik hanya setelah:
- tinjauan tenaga medis untuk rules/content;
- tinjauan privasi/consent;
- seluruh critical security tests lulus;
- fallback AI diuji;
- backup/restore dan penghapusan diuji (termasuk skenario Auth sukses + update
  status gagal serta rekonsiliasi);
- migration 0001–0005 berhasil dari database kosong;
- uji beban terdokumentasi.
