# HEMOSYS — Testing Strategy

**Versi:** 1.0-draft

## 1. Tujuan

Memastikan aplikasi berfungsi, aturan deterministik, output AI terkendali, data terlindungi, dan kapasitas awal sesuai target pengujian.

## 2. Functional Testing

### Auth
- Stage 4.2 sudah diuji di kode lokal: registrasi, login, logout, restore sesi saat reload, listener auth, loading state tanpa flash, validasi form, error aman, protected/public-only route, safe internal redirect, dan cleanup subscription.
- Registrasi mengirim `display_name` sebagai metadata; konfirmasi email tanpa session menampilkan instruksi, bukan menganggap pengguna login.
- Logout gagal mempertahankan sesi dan menampilkan error; logout sukses mengarahkan ke login.
- Belum diimplementasikan/diuji: password reset, delivery dan expiry email konfirmasi nyata, session expiry/refresh nyata, reautentikasi, dan consent flow.
- Consent flow harus tersimpan dengan versi notice; pengguna yang belum memenuhi persyaratan consent tidak boleh mengakses fitur yang mensyaratkannya.
- Age band: deklarasi `under_12`/`12_15`/`16_17`/`18_plus` tersimpan lewat backend; client tidak dapat menulis langsung; tidak ada pemblokiran fitur sebelum kebijakan disetujui.
- Penghapusan akun: pengajuan butuh reautentikasi segar + frasa `HAPUS AKUN`; satu permintaan pending; pembatalan berfungsi; tidak ada auto-delete.

### Kuesioner
- Semua 20 pertanyaan tampil sesuai sumber.
- Urutan, redaksi, dan opsi tidak berubah.
- Q19 dan Q20 opsional sesuai petunjuk.
- Validasi usia, angka Hb, tanggal, berat, tinggi, dan LILA.
- Draft/submit dan pencegahan double submit.
- Riwayat hanya terlihat pemilik.
- Frontend Stage 4.3 sudah diuji (bagian 7e): alur enam langkah, validasi wajib, navigasi, tinjauan, dan penyelesaian lokal tanpa penyimpanan.
- Stage 4.4 menambahkan submit server-side + riwayat (bagian 7f): Q1–Q20 dikirim ke backend, tersimpan di database lokal, dan dapat dibaca kembali di riwayat/detail milik sendiri.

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
  Pada Stage 4.1 form login/registrasi masih dinonaktifkan; kondisi itu sudah
  digantikan implementasi auth Stage 4.2. Skip link, label input, serta heading
  utama tersedia.
- Build produksi yang disajikan Wrangler di `:8788` juga mengembalikan
  `200` untuk semua route langsung di atas (Pages SPA fallback berfungsi).
- Batas: bagian ini hanya verifikasi shell Stage 4.1. Auth diuji terpisah pada
  Stage 4.2; kuesioner, data skrining, hasil, dan TTD belum diimplementasikan.

### 7d. Frontend auth (Stage 4.2)

Implementasi yang diuji:

- `src/features/auth/`: validasi form, error mapping aman, safe redirect,
  Supabase Auth service, provider, protected/public-only guard, loading screen,
  password field, dan UI login/register/logout.
- Komponen DOM test memakai `@testing-library/react` + `jsdom`; service auth
  dimock untuk unit/integration. Saat Stage 4.2, `npm test` mencakup 79 test
  (9 file), termasuk 29 test auth: validasi, redirect berbahaya, error generik,
  kontrak service `display_name`, restore sesi, race listener/getSession,
  cleanup subscription, redirect protected, public-only, email confirmation, dan
  logout gagal/sukses.
- `npm run typecheck`, `npm run check:db`, dan `npm run test:runtime` (27/27)
  tetap lulus setelah perubahan.
- Browser lokal (Vite `:5173` + mock `:54321`): redirect protected tanpa sesi,
  login akun seed, session bertahan setelah reload, logout, registrasi tanpa
  session menampilkan instruksi konfirmasi, login akun belum terkonfirmasi
  menampilkan pesan `email_not_confirmed`, profil membaca nama/email dari sesi,
  menu/logout mobile, dan public header menampilkan Dashboard. Tidak ada
  overflow horizontal atau error/warning console tak terduga; satu error
  network 400 di DevTools adalah respons login yang memang diuji gagal.
- Build production (`dist`) disajikan Wrangler `:8788`: route langsung `/`,
  `/login`, `/register`, `/dashboard`, `/profile`, `/education`, dan 404
  mengembalikan `200` (SPA fallback); login dan persistence sesi berfungsi
  terhadap mock lokal. Build memakai `.env.local` mock, jadi artefak ini
  **bukan** artefak siap deploy.

Batas:

- Mock Auth tidak memverifikasi signature, tidak mengirim email, tidak
  menyediakan endpoint konfirmasi, dan tidak menguji expiry/refresh token nyata
  atau rate limiting GoTrue.
- Password reset, reautentikasi, consent/age-band, dan seluruh fitur data
  pengguna belum diimplementasikan.
- Satu peringatan build: chunk JS sekitar 510 kB (146 kB gzip) karena SDK
  Supabase; belum dioptimalkan dengan code splitting.

### 7e. Frontend kuesioner (Stage 4.3)

Implementasi yang diuji:

- `src/features/screening/` — katalog 20 pertanyaan (lima bagian), tipe jawaban,
  model Q3 (`Belum menstruasi` atau usia), Q19/Q20 parsial, validasi, ringkasan
  jawaban, dan peringatan konsistensi Q2/Q3 tanpa menimpa jawaban.
- `src/pages/ScreeningPage.tsx` — alur enam langkah (A–E + tinjauan), progres,
  radio card, input usia/Hb/berat/tinggi/LILA, tanggal, validasi per bagian,
  fokus ke pertanyaan pertama yang belum dijawab, halaman tinjauan dengan tombol
  Ubah, dan penyelesaian lokal (tidak ada pengiriman/penyimpanan).
- Unit + integration (`jsdom`): integrity instrumen (jumlah, urutan, redaksi,
  opsi, wajib/opsional), validasi (18 wajib, 2 opsional, angka/tanggal tidak
  valid, validasi per bagian), ringkasan (parsial vs kosong), dan alur DOM
  (persistensi antar langkah, blokir kosong, navigasi langkah, Q2 tidak
  mengubah Q3, review, penyelesaian lokal tanpa storage). `npm test` sekarang
  **102 test / 11 file** (Stage 4.3 menambah 23 test di 2 file).
- Browser lokal (Vite `:5173` + mock `:54321`): login seed, masuk `/screening`
  dari dashboard, validasi wajib dengan fokus ke pertanyaan 1, isi seluruh
  langkah A–E, Q19/Q20 parsial (Hb 11,5 + tanggal + berat + tinggi) tampil di
  tinjauan, tombol Ubah kembali ke bagian, selesaikan peninjauan → konfirmasi
  lokal, radio card dapat diklik dan dapat dinavigasi dengan keyboard
  (ArrowDown/Space), dan tidak ada overflow horizontal pada viewport
  1440×1000, 390×844, dan 320×720.
- Route protected `/screening`: tanpa sesi dialihkan ke login; route langsung
  `/screening` di build produksi (Wrangler `:8788`) mengembalikan `200` (SPA
  fallback). Build memakai `.env.local` mock, jadi artefak ini **bukan**
  artefak siap deploy.
- `npm run typecheck`, `npm run check:db`, dan `npm run test:runtime` (27/27)
  tetap lulus; build menghasilkan JS 533.57 kB (151.71 kB gzip) dan CSS
  34.72 kB (6.96 kB gzip) dengan peringatan ukuran chunk yang sama seperti
  Stage 4.2.

Batas (Stage 4.3):

- Pada akhir Stage 4.3 tidak ada persistensi, skoring, interpretasi, atau
  riwayat; jawaban hilang saat halaman dimuat ulang. Stage 4.4 menambahkan
  penyimpanan & riwayat (bagian 7f).
- Safe redirect Stage 4.2 belum memuat `/screening`, sehingga login yang berasal
  dari `/screening` tanpa sesi kembali ke dashboard, bukan ke kuesioner.
  (Diperbaiki di Stage 4.5 — lihat bagian 7g.)
- Batas usia Q1 mengikuti kebijakan produk yang masih menunggu persetujuan;
  validasi hanya memeriksa angka bulat positif, tanpa batas klinis.
- Karakter `3–6`/`1–2` pada opsi mengikuti brief terbaru; penulisan persis di
  `kuesioner sirani 1.docx` perlu dikonfirmasi sebelum rilis.

### 7f. Integrasi data skrining (Stage 4.4)

Implementasi yang diuji:

- Migrasi `0006`: kolom `screening_sessions.client_request_id` + partial unique
  index; RPC `private.submit_screening` (security definer). `npm run check:db`
  menjalankan seluruh migrasi dari database kosong dan skenario RLS; skenario
  baru memverifikasi submit atomik, idempotensi per `client_request_id`, isolasi
  per pengguna, `client_request_id` null ditolak, dan bahwa `authenticated`
  tidak dapat memanggil RPC langsung.
- DB isolation test (via RLS script): setelah submit, jumlah jawaban tepat; sesi
  milik pengguna lain tidak terlihat oleh klien; RPC tidak diekspos ke klien.
- API runtime (`npm run test:runtime`, kini 41 pemeriksaan): 401 tanpa/ token
  tidak valid, POST valid `201`, jawaban 18 baris tersimpan, POST ulang
  idempoten `200` tanpa duplikasi, GET list milik sendiri, GET detail milik
  sendiri, detail pengguna lain `404`, `user_id` palsu `400`, Q1–Q18 kosong
  `400`, opsi tidak valid `400`, Q19/Q20 kosong `201`, Q19/Q20 parsial `201`,
  body JSON rusak `400`, dan kegagalan database disuntikkan mock → `500`.
- Frontend unit/integration (`jsdom`): kontrak submit (valid/parsial/unknown
  key/tipe invalid), mapping ke baris DB dan balik (round-trip), submit dengan
  loading + double-submit dicegah, jawaban dipertahankan saat request gagal dan
  bisa dicoba ulang, konfirmasi hanya setelah respons sukses, halaman riwayat
  (empty/error/daftar/pagination), dan detail jawaban tanpa interpretasi.
- Tidak ada secret di frontend bundle (hanya `VITE_SUPABASE_URL` +
  `VITE_SUPABASE_ANON_KEY`); service-role key hanya di environment server.
  Jawaban tidak pernah ditulis ke `localStorage`/`sessionStorage` dan tidak
  dicatat ke log/audit metadata.
- Browser lokal (Vite `:5173` + mock `:54321`): kirim kuesioner → konfirmasi
  tersimpan, lalu riwayat menampilkan catatan dan detail jawabannya; cek
  overflow horizontal pada viewport desktop dan mobile.

Batas:

- Seluruh pengujian memakai mock Supabase lokal + PGlite; PostgREST/grant, JWT
  asli, RLS dengan klaim nyata, dan Auth Admin API belum diuji terhadap Supabase
  Cloud (sengaja tidak dibuat pada tahap ini).
- Routing ke RPC, constraint `numeric 0–10000`, dan perilaku transaksi hanya
  diverifikasi lewat PGlite/mock; perilaku Postgres produksi perlu dikonfirmasi
  setelah proyek Supabase tersedia.
- Endpoint membaca/menulis lewat service role dengan filter `user_id` eksplisit;
  di Supabase nyata, service role bypass RLS sehingga otorisasi baris tetap
  menjadi tanggung jawab kode Functions.

### 7g. Pengalaman skrining & integrasi akun (Stage 4.5)

Implementasi yang diuji:

- Dashboard: nama tampilan pengguna + ringkasan skrining dari `GET
  /api/screenings` dengan state loading/error/empty; tidak ada statistik atau
  ringkasan kesehatan buatan.
- Profil & age band: `GET/PUT /api/account/age-band` untuk menampilkan,
  mengedit, menyimpan, dan membaca kembali nilai; loading, error + retry,
  cegah double-submit, dan tampilan hanya diperbarui setelah respons sukses.
- Penghapusan akun: `GET/POST/DELETE /api/account/deletion-request` untuk
  status terakhir, pengajuan (frasa `HAPUS AKUN` wajib), dan pembatalan
  pending; semua status (pending/approved/rejected/cancelled/completed/failed)
  dirender; `403` reautentikasi ditampilkan tanpa simulasi sukses; tidak ada
  persetujuan mandiri dan tidak ada detail internal workflow yang diekspos.
- Safe redirect: daftar putih diperluas ke `/screening`, `/screening/history`,
  `/screening/history/:id` (UUID saja); URL eksternal/protocol-relative/
  kredensial dan UUID tidak valid ditolak; deep link tanpa sesi kembali ke
  tujuan setelah login. Registrasi dan email confirmation tidak berubah.
- Navigasi: empat tujuan (Dashboard, Skrining, Riwayat Skrining, Profil)
  konsisten desktop/mobile, state aktif eksklusif (Skrining hanya di
  `/screening`), menu seluler terbuka/tertutup dengan Escape dan setelah
  navigasi.
- Riwayat/detail: loading/error/empty, pagination, detail hanya milik sendiri
  (`404` tanpa membocorkan keberadaan data), kembali ke riwayat, jawaban
  dikelompokkan per bagian, Q19/Q20 parsial dipertahankan, tanpa interpretasi.

Hasil:

- Unit/component (`jsdom`): `npm test` kini **137 test / 15 file**. Tambahan
  Stage 4.5: `redirect.test.ts` (daftar putih + penolakan berbahaya),
  `navigation.test.tsx` (state aktif), `account-profile.test.tsx` (age band
  tampil/simpan/fail/retry, frasa konfirmasi, pending/cancel, 403 reauth,
  error), tambahan deep-link & tujuan eksternal di `auth-routing.test.tsx`,
  dan detail `404` tanpa bocor di `screening-history.test.tsx`.
- API/backend (Wrangler + mock, `npm run test:runtime`): **41/41** — endpoint
  account tidak diubah; tetap lolos (age band PUT valid/invalid, deletion
  ajukan/duplikat/cancel, 403 tanpa `auth_time`/`amr`, admin workflow). Tidak
  ada migration baru (tabel 0005 + migrasi 0001–0006 sudah mencukupi).
- `npm run check:db`: lulus (migrasi 0001–0006 + RLS; age band/deletion tetap
  client-select-only).
- Build: lulus; JS 559.25 kB (157.31 kB gzip), CSS 35.31 kB (7.06 kB gzip),
  peringatan ukuran chunk sama seperti sebelumnya. Tidak ada service-role key
  di bundle.
- Browser lokal (Vite `:5173` + mock `:54321`): login → dashboard (sapaan +
  summary), deep link `/screening` tanpa sesi → login → kembali ke kuesioner,
  kirim kuesioner → dashboard "Skrining terakhir" (1 catatan), riwayat →
  detail (jawaban per bagian + Hb parsial), profil: age band diisi → tersimpan
  → tetap setelah reload, ajukan hapus (`HAPUS AKUN`) → "Menunggu peninjauan"
  → batal → "Dibatalkan", logout. Menu seluler: 4 tujuan, state aktif, tutup
  dengan Escape dan setelah navigasi. Tidak ada overflow horizontal di
  1440×1000, 1280×900, 390×844, dan 320×720 serta 0 error console.

Batas (Stage 4.5):

- Reautentikasi penghapusan (`auth_time`/`amr`) hanya diuji dengan token mock
  sintetis; perilaku GoTrue asli dan refresh token nyata tetap menunggu
  proyek Supabase Cloud.
- Kelompok usia tidak memblokir fitur (kebijakan akses institusi belum final);
  UI hanya menyimpan deklarasi.
- Mock tidak memverifikasi signature JWT; seluruh hasil di atas bukan bukti
  perilaku produksi Supabase.

### 7h. Pusat edukasi statis (Stage 4.6)

Implementasi yang diuji:

- `/education` dan `/education/:slug` berada di `PublicLayout`: dapat dibuka
  tanpa login, dan pengguna authenticated tetap melihat tautan Dashboard.
- Konten statis bertipe di `src/features/education/`: lima artikel, empat
  kategori, delapan sumber resmi (WHO, Kemenkes RI, UNICEF), helper waktu
  baca/pencarian/artikel terkait, lima ilustrasi SVG orisinal, dan renderer
  blok (heading, paragraf, list, callout, FAQ `details`/`summary`) tanpa
  `dangerouslySetInnerHTML`.
- Pusat edukasi: artikel unggulan, filter kategori dengan `aria-pressed`,
  kartu artikel, waktu baca, CTA skrining, dan disclaimer. Detail artikel:
  sumber dengan tautan eksternal `target="_blank" rel="noreferrer"`, artikel
  terkait, CTA skrining, dan fallback slug tidak dikenal.
- Navigasi aplikasi kini lima tujuan (Dashboard, Skrining, Riwayat Skrining,
  Edukasi, Profil); kartu Edukasi di dashboard diperbarui agar tidak lagi
  menyebut materi “sedang disiapkan”.

Hasil:

- Unit/component (`jsdom`): `npm test` kini **149 test / 16 file**.
  `education.test.tsx` menambah 11 test: integritas lima artikel/slug/kategori,
  kelengkapan sumber HTTPS + tanggal akses, waktu baca wajar, tidak ada HTML
  mentah, artikel terkait tanpa duplikasi, slug tidak dikenal, filter kategori,
  CTA skrining, isi/sumber/FAQ artikel, dan fallback 404. `navigation.test.tsx`
  diperbarui ke lima tujuan + state aktif Edukasi di pusat dan detail artikel.
- `npm run typecheck`, `npm run build`, `npm run check:db`, dan
  `npm run test:runtime` (**41/41**) lulus. Tidak ada migration, endpoint,
  tabel, atau environment variable baru. Build: JS 600.50 kB (168.99 kB gzip),
  CSS 36.84 kB (7.29 kB gzip); peringatan ukuran chunk tetap sama.
- Browser lokal (Vite `:5173` + mock `:54321` + Pages `:8788`): tanpa login,
  `/education` dan artikel tampil dengan header publik (Masuk/Daftar); CTA
  skrining mengarah ke login; filter TTD menyisakan satu artikel; FAQ dapat
  dibuka; tautan sumber memakai tab baru; slug tidak dikenal menampilkan
  fallback; pengguna authenticated melihat tautan Dashboard dan Edukasi di
  navigasi aplikasi. Tidak ada overflow horizontal pada 1440×900, 1280×900,
  390×844, dan 320×700, serta 0 error console setelah mock/Pages aktif.
- Build `dist` yang disajikan Wrangler `:8788` mengembalikan `200` untuk
  `/education`, detail artikel, dan slug tidak dikenal (SPA fallback).

Batas (Stage 4.6):

- Konten adalah data statis di bundle; perubahan artikel memerlukan perubahan
  kode dan build/deploy ulang. Tidak ada CMS, alur editorial, atau tabel konten.
- Sumber sudah ditautkan dan klaim utama diperiksa, tetapi konten belum melalui
  tinjauan tenaga medis formal. Tinjauan itu tetap menjadi syarat rilis.
- Tanggal akses sumber tercatat 15 Desember 2026; tautan eksternal dapat berubah
  setelah tanggal tersebut.
- Pencarian artikel, penanda baca, dan personalisasi belum tersedia.

### Stage 4.7 — performa dan kualitas antarmuka

Perubahan: pemuatan halaman per rute (`React.lazy` + `Suspense`/`PageLoading`),
fokus keyboard menu seluler dan validasi Login/Registrasi, serta metadata
publik (`description`, `og:title`, `og:description`). Tidak ada perubahan
logika kuesioner, ruleset, API, auth, RLS, migration, atau dependensi.

Hasil:

- Unit/component (`jsdom`): `npm test` kini **152 test / 18 file** (bertambah
  `mobile-navigation.test.tsx`, `document-title.test.tsx`, dan asersi fokus di
  `auth-routing.test.tsx`; `account-profile.test.tsx` dibuat lebih deterministik
  tanpa mengurangi cakupan).
- `npm run typecheck`, `npm run build`, `npm run check:db`, dan
  `npm run test:runtime` (**41/41**) lulus.
- Build: entry JS **497.09 kB (143.80 kB gzip)**, CSS 36.96 kB (7.32 kB gzip);
  sebelumnya 600.50 kB (168.99 kB gzip). Peringatan chunk >500 kB hilang.
  Chunk rute terpisah: Login 2.70, Riwayat 3.60, Detail 3.63, Register 4.58,
  Dashboard 5.80, Edukasi 6.51, Artikel 7.31, kuesioner 11.13, Profil 13.22,
  Skrining 17.82, illustrations 30.27 kB.
- Browser produksi (Pages `:8788` + mock `:54321`): rute awal hanya memuat
  entry + CSS; Dashboard/Riwayat masing-masing satu request `GET /api/screenings`
  tanpa duplikasi. Responsif tanpa overflow horizontal dan tanpa error console
  pada 1440×1000, 1280×900, 768×1024, 390×844, 320×720 untuk landing, edukasi,
  detail artikel, login, register, 404, dashboard, skrining, riwayat, detail
  skrining (data nyata), dan profil. `Escape` mengembalikan fokus ke tombol menu
  publik dan aplikasi; validasi kosong memfokuskan `login-email` dan
  `register-name`.

Batas (Stage 4.7):

- Metadata publik diperbarui lewat JavaScript klien; perayap yang tidak
  mengeksekusi JS hanya melihat default `index.html`. Pra-render/SSG tidak
  termasuk lingkup.
- Konten artikel dan lima ilustrasi tetap satu chunk bersama yang hanya dimuat
  pada rute edukasi; pemecahan per artikel belum dilakukan.
- Batas klinis Stage 4.6 (tinjauan tenaga medis formal) tetap berlaku.

### Stage 5.1A.1 — persiapan kompatibilitas RPC Supabase

Perubahan: migrasi `0007_expose_screening_rpc.sql` menambah
`public.submit_screening` sebagai wrapper `SECURITY DEFINER` (`search_path = ''`)
yang mendelegasikan ke `private.submit_screening`; EXECUTE hanya untuk
`service_role`. Tidak ada perubahan frontend, Auth, RLS, atau kuesioner.

Hasil:

- `npm run check:db`: lulus untuk migrasi 0001–0007. `rls_checks.sql` kini
  memverifikasi signature wrapper, `service_role` dapat mengeksekusi wrapper,
  `anon`/`authenticated` ditolak untuk wrapper maupun fungsi private, `anon`
  tidak punya USAGE schema `private`, dan atomicity/idempotensi tetap lulus.
- `npm test` **152/152 (18 file)**, `npm run typecheck` lulus,
  `npm run test:runtime` **41/41**, `npm run build` lulus (entry JS
  497.09 kB / 143.80 kB gzip).
- `supabase init` (CLI 2.122.1) menghasilkan `supabase/config.toml`; `[api].schemas`
  hanya `public` dan `graphql_public`. `.temp`/`.branches` di-ignore di root
  dan `supabase/.gitignore`.

Batas: PGlite membuktikan grant/EXECUTE dan delegasi wrapper, tetapi bukan
perilaku PostgREST remote. Verifikasi anon/authenticated ditolak lewat HTTP dan
schema `private` tidak terekspos dilakukan saat staging terhubung (Stage 5.1B).

### Stage 5.3 — service_role least-privilege grants (applied)

Inspeksi staging nyata menemukan `service_role` belum punya grant tabel
(`SELECT public.profiles` → `403/42501`), meski key valid dan Auth Admin API
bisa diakses. Migrasi `0008_service_role_table_grants.sql` diterapkan ke
staging dan diverifikasi dengan matriks:

- SELECT: profiles, user_roles, screening_sessions, screening_answers,
  screening_results, screening_explanations.
- SELECT/INSERT/UPDATE: profile_age_bands, account_deletion_requests.
- INSERT: admin_audit_logs.
- Tanpa grant: educational_contents, consent_notices, consent_records,
  ttd_schedules, ttd_logs (belum dipakai backend).
- Tidak ada default privilege otomatis; objek baru wajib memakai GRANT eksplisit
  sesuai kebutuhan pada migration berikutnya.
- Blok verifikasi SQL memeriksa matriks, RLS aktif, RPC tetap hanya
  `service_role`, dan tabel service-only tidak dapat ditulis role klien.

`npm run check:db` lulus untuk 0001–0008, termasuk blok verifikasi tersebut.
Remote staging mencatat 0008; matriks privilege, RLS, RPC, dan default privilege
tidak berubah telah diverifikasi.

### Stage 6.1 — Fondasi AI (foundation only)

- Verifikasi aturan: belum ada skor/bobot/kategori/ambang Hb/katalog tindak
  lanjut final; rule engine dan `screening_results` belum diimplementasikan.
- Ditambahkan core provider-netral: input/output validation, timeout/error
  orchestration, config validation, dan mock provider untuk unit test.
- 26 unit test AI baru; total **184 test / 23 file**.
- Adapter HTTP TokenHarbor, endpoint AI, autentikasi/ownership endpoint, dan UI
  AI **belum dibuat** sampai kontrak provider dan aturan klinis disetujui.
- Tidak ada API key/provider nyata yang dipanggil.

### Stage 6.2.1 — Penyelarasan kuesioner dengan sumber

- `QUESTIONNAIRE_QUESTIONS` diselaraskan dengan `kuesioner sirani 1.docx`
  (redaksi, urutan, opsi, lima bagian, Q4–Q7, Q8–Q13, Q15).
- Q11 dan Q13 memakai skala `Tidak pernah / Kadang-kadang / Sering`.
- `QUESTIONNAIRE_VERSION` dinaikkan ke `1.1`; sesi lama `1.0` ditampilkan
  sebagai jawaban mentah, bukan dipetakan ke pertanyaan baru.
- Payload `q1`–`q20` dan sub-field Q19/Q20 tidak berubah strukturnya.
- Total unit/component: **185 test / 23 file**; typecheck, test, build lulus.
- Tidak ada perubahan schema, migration, RLS, staging, atau scoring/AI.

### Stage 6.5.9 — Integrasi penjelasan hybrid

- Unit endpoint `tests/unit/screening-explanation-endpoint.test.ts`:
  - pemilik mendapat deterministic explanation,
  - orchestrator sukses mengembalikan penjelasan AI,
  - pengguna lain `404`,
  - sesi tanpa result `409`,
  - tanpa autentikasi `401`,
  - orchestrator gagal → deterministic,
  - Rule Engine result tidak berubah,
  - respons tidak membocorkan provider/model.
- Unit frontend `tests/unit/screening-explanation-view.test.tsx`:
  - loading state,
  - deterministic dan AI source indicator,
  - pendidikan/next step ditampilkan tanpa kode `REC-*`,
  - error server + retry,
  - sesi tanpa penjelasan tanpa retry,
  - struktur heading aksesibel.
- Runtime `npm run test:runtime`:
  - explanation tanpa token `401`,
  - explanation pengguna lain `404`,
  - explanation milik sendiri deterministic,
  - sesi tanpa result `409`,
  - detail/result tidak berubah setelah explanation.
- Halaman completion/detail diuji dengan mock fetch yang memisahkan response
  penjelasan; hasil Rule Engine tetap tampil saat penjelasan error.
- Regression: `npm test`, `npm run typecheck`, `npm run build`, dan
  `npm run test:runtime`.
- Belum diuji: live health data, screen reader manual, dan persistensi
  penjelasan.

## 8. Regression dan Release Gate

Setiap perubahan questionnaire mapping, ruleset, prompt, RLS, atau schema harus memicu regression test. Rilis publik hanya setelah:
- tinjauan tenaga medis untuk rules/content;
- tinjauan privasi/consent;
- seluruh critical security tests lulus;
- fallback AI diuji;
- backup/restore dan penghapusan diuji (termasuk skenario Auth sukses + update
  status gagal serta rekonsiliasi);
- migration 0001–0008 berhasil dari database kosong;
- uji beban terdokumentasi.
