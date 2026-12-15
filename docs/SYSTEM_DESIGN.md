# HEMOSYS — System Design

**Versi:** 1.0-draft

## 1. Arsitektur Tingkat Tinggi

```text
Browser (React + Vite + TypeScript)
        |
        | HTTPS
        v
Cloudflare Pages / Workers API
        |                         \
        |                          \ TokenHarbor API
        v                           \ (server-to-server only)
Supabase Auth + PostgreSQL           LLM explanation
        |
        +-- profiles
        +-- screening_sessions / answers / results
        +-- TTD schedules / logs
        +-- education content (Stage 4.6: statis di build, bukan tabel)
        +-- admin audit logs
```

Frontend tidak menyimpan secret TokenHarbor atau Supabase service-role key. Semua operasi sensitif dilakukan melalui API server-side dan/atau kebijakan Supabase RLS yang benar.

## 2. Komponen

### Frontend
- Landing page dan halaman edukasi publik.
- Auth dan consent flow.
- Dashboard pengguna.
- Wizard kuesioner 20 pertanyaan.
- Halaman hasil dan riwayat.
- Checklist TTD.
- Dashboard admin.

### Struktur frontend aktual (Stage 4.1–4.6)
- `src/app/` — router, konfigurasi navigasi, dan shell aplikasi.
- `src/components/layout/` — header/footer publik, header aplikasi, skip link, dan scroll restoration.
- `src/components/ui/` — komponen presentasional kecil (tombol, kartu, badge, form field, ikon).
- `src/features/auth/` — Supabase Auth service, provider, session state, guard, validasi, dan error mapping.
- `src/features/screening/` — kontrak data terpusat (katalog pertanyaan + validasi + mapping baris DB), API client, model jawaban, dan ringkasan jawaban.
- `src/features/account/` — API client akun (age band + permintaan penghapusan akun) yang memanggil endpoint `/api/account/*` dengan token sesi.
- `src/features/education/` — konten edukasi statis bertipe (lima artikel, empat kategori, delapan sumber), helper waktu baca/pencarian, ilustrasi SVG orisinal, dan renderer blok aman.
- `src/pages/` — halaman untuk setiap route.
- `src/hooks/`, `src/lib/`, `src/styles/` — hook, util, dan design token.

Route publik: `/`, `/education`, `/education/:slug`, dan halaman 404. `/login` dan `/register` adalah public-only (pengguna authenticated dialihkan ke dashboard). Route aplikasi protected: `/dashboard`, `/profile`, `/screening`, `/screening/history`, `/screening/history/:id`. Pengguna authenticated yang membuka halaman edukasi tetap memakai shell publik (header/footer publik), dengan tautan Dashboard di header.

Stage 4.2 mengimplementasikan registrasi, login, logout, session restoration, auth listener, validasi form, error aman, loading guard, serta redirect internal terbatas. Route guard adalah kontrol UX, bukan otorisasi data; RLS dan backend tetap menjadi batas keamanan. Mock Supabase lokal menyediakan subset GoTrue untuk pengujian, bukan Auth produksi. Consent/age-band, hasil, TTD, dan admin belum diimplementasikan pada tahap ini.

Stage 4.3 mengimplementasikan wizard kuesioner 20 pertanyaan sebagai alur lokal terproteksi di `/screening`: enam langkah (bagian A–E ditambah tinjauan), progres yang berubah per langkah, validasi format di klien, Q1–Q18 wajib dan Q19–Q20 opsional (boleh diisi sebagian), navigasi yang tidak melewati bagian yang belum lengkap, fokus otomatis ke pertanyaan yang belum dijawab, dan halaman tinjauan dengan tombol Ubah. Jawaban hanya hidup dalam state komponen selama sesi; tidak ada penyimpanan browser (localStorage/sessionStorage) dan belum ada skoring/interpretasi.

Stage 4.4 mengintegrasikan kuesioner dengan backend dan database tanpa Supabase Cloud:
- Kontrak satu sumber (`src/features/screening/questionnaire.ts`) dipakai frontend dan Cloudflare Functions (validasi, kode jawaban, mapping ke baris `screening_answers`) sehingga tidak ada dua definisi validasi.
- `POST /api/screenings` memverifikasi `requireUser`, memvalidasi seluruh payload di server (Q1–Q18 wajib, Q19–Q20 opsional/parsial, key tidak dikenal ditolak, `user_id` dari klien ditolak), lalu memanggil RPC `private.submit_screening` (migrasi `0006`) untuk menyimpan sesi `submitted` + jawaban secara atomik dan idempoten per `client_request_id`.
- `GET /api/screenings` (pagination, hanya milik sendiri) dan `GET /api/screenings/:id` (detail milik sendiri; selain itu `404`).
- Frontend menambah loading, cegah double-submit, pertahankan jawaban saat request gagal, pesan sukses hanya setelah respons sukses, serta halaman `/screening/history` dan `/screening/history/:id` untuk riwayat dan detail jawaban tanpa interpretasi.

Stage 4.5 menyelaraskan pengalaman pengguna (dashboard, profil, skrining, riwayat, detail, dan autentikasi) tanpa mengubah arsitektur:

- Dashboard menampilkan nama tampilan pengguna dan mengambil ringkasan skrining sungguhan dari `GET /api/screenings` (jumlah total + sesi terakhir) dengan state loading/error/empty; tidak ada statistik atau ringkasan kesehatan yang dibuat-buat.
- Profil mengintegrasikan akun dengan backend: data akun dari sesi, editor kelompok usia (`GET/PUT /api/account/age-band`), dan panel status penghapusan akun (`GET/POST/DELETE /api/account/deletion-request`). Kelompok usia adalah deklarasi mandiri (tanpa tanggal/tahun lahir, tidak diisi dari jawaban kuesioner, tidak memblokir akun) dan hanya diperbarui setelah respons backend sukses.
- Alur penghapusan akun di profil: tampilkan status terakhir (pending/approved/rejected/cancelled/completed/failed), ajukan dengan frasa konfirmasi `HAPUS AKUN`, dan batalkan bila masih pending. Tidak ada persetujuan mandiri, tidak ada penghapusan dari browser, dan detail internal workflow tidak ditampilkan; batas reautentikasi backend (`403`) disampaikan apa adanya.
- Safe redirect memuat tujuan internal yang diizinkan: `/dashboard`, `/profile`, `/education`, `/screening`, `/screening/history`, dan `/screening/history/:id` (UUID). `/education` kini publik, tetapi tetap diizinkan sebagai tujuan redirect internal yang aman. URL eksternal/protocol-relative/kredensial tetap ditolak.
- Navigasi aplikasi memuat lima tujuan konsisten di desktop dan seluler: Dashboard, Skrining, Riwayat Skrining, Edukasi, Profil — dengan state aktif yang benar (Skrining hanya di `/screening`; Riwayat Skrining juga di detail; Edukasi juga di detail artikel).

Stage 4.6 mempublikasikan pusat edukasi statis:

- `/education` dan `/education/:slug` berada di `PublicLayout`, sehingga dapat dibaca tanpa login. Pengguna authenticated tetap melihat tautan Dashboard; tautan skrining tetap tersedia di pusat edukasi dan di akhir setiap artikel.
- Konten berada di `src/features/education/content.ts` sebagai data TypeScript bertipe: lima artikel, empat kategori, dan delapan sumber resmi (WHO, Kemenkes RI, UNICEF) dengan tanggal publikasi/akses. Tidak ada CMS, dashboard admin konten, CRUD, endpoint API, migration, atau tabel database baru.
- Pusat edukasi menyediakan artikel unggulan, filter kategori dengan state aktif, kartu artikel, waktu baca yang dihitung dari isi, sumber per artikel, dan artikel terkait. Detail artikel merender blok teks/list/callout/FAQ sebagai komponen React tanpa `dangerouslySetInnerHTML`.
- Ilustrasi dibuat sebagai SVG orisinal di `src/features/education/illustrations.tsx`; tidak ada aset eksternal atau hotlinking. Semua halaman memakai design token dan komponen UI yang sudah ada.
- Konten menjelaskan anemia, zat besi, gizi seimbang, menstruasi, dan TTD secara edukatif tanpa diagnosis, ambang Hb, dosis pribadi, atau klaim pengobatan. Batas ini dinyatakan di pusat edukasi dan di setiap artikel.

Stage 4.7 mengoptimalkan performa dan kualitas antarmuka tanpa mengubah logika bisnis, kontrak API, auth, atau skema database:

- Pemuatan halaman per rute memakai `React.lazy` + `Suspense` dengan fallback `PageLoading` (`role="status"`, `aria-live`, menghormati `prefers-reduced-motion`) di `PublicLayout` dan `AppLayout`. Hanya Landing dan NotFound yang tetap eager; Dashboard, Login, Register, Skrining, Riwayat, Detail, Profil, dan Edukasi dipecah per rute sehingga route pertama hanya mengunduh entry + CSS.
- Ukuran entry turun dari 600.50 kB (168.99 kB gzip) menjadi 497.09 kB (143.80 kB gzip); peringatan Vite >500 kB hilang. Tidak ada perubahan dependensi. `illustrations` tetap satu chunk bersama karena hanya dimuat pada rute edukasi (30.27 kB / 9.30 kB gzip); pemecahan lebih jauh dinilai tidak sepadan.
- Fokus keyboard diperbaiki: menu seluler mengembalikan fokus ke tombol pemicu saat `Escape`, dan validasi Login/Registrasi memfokuskan isian pertama yang salah. `useDocumentTitle` kini juga memperbarui `description`, `og:title`, dan `og:description` untuk halaman publik dan mengembalikannya saat unmount; `index.html` menambah default `og:*`.

Stage 5.1A.1 menyiapkan kompatibilitas Supabase Cloud tanpa menghubungkan remote:
- `private.submit_screening` tetap menjadi implementasi atomik/idempoten. Migrasi `0007` menambah `public.submit_screening` sebagai wrapper `SECURITY DEFINER` dengan `search_path = ''`, revoke dari PUBLIC, dan EXECUTE hanya untuk `service_role`.
- Backend tetap memanggil `client.rpc('submit_screening', ...)` memakai service-role client server-side; `p_user_id` selalu berasal dari hasil verifikasi `auth.getUser(token)`, bukan body request.
- Schema `private` tetap tidak diekspos PostgREST (`config.toml` default: `public`, `graphql_public`).

### Backend API
- Validasi request dan session.
- Otorisasi role.
- Persistensi data.
- Pemanggilan mesin aturan TypeScript.
- Pemanggilan TokenHarbor untuk penjelasan.
- Ekspor data admin.
- Audit log.
- Rate limiting dan penanganan error.

### Rule engine
- Fungsi murni/deterministik.
- Tidak memanggil LLM.
- Menghasilkan struktur temuan dan metadata.
- Menyimpan versi aturan yang digunakan.

### AI explanation service
- Menerima hanya data temuan yang diperlukan.
- Tidak menerima nama, email, alamat, atau identitas langsung.
- Menghasilkan penjelasan dengan format terstruktur.
- Output divalidasi sebelum disimpan/ditampilkan.
- Tidak berwenang mengubah hasil rule engine.

## 3. Alur Pengguna

1. Pengunjung membuka landing page.
2. Pengguna membaca penjelasan dan pemberitahuan privasi.
3. Pengguna mendaftar dan menyelesaikan alur persetujuan yang ditetapkan.
4. Pengguna masuk ke dashboard.
5. Pengguna memulai kuesioner.
6. Frontend memvalidasi format input; backend memvalidasi ulang.
7. Backend menyimpan sesi dan jawaban.
8. Rule engine menghitung temuan deterministik.
9. Backend menyimpan hasil beserta `ruleset_version`.
10. Backend dapat meminta LLM membuat penjelasan dari temuan terstruktur.
11. Output AI divalidasi; jika gagal, gunakan teks fallback yang disetujui.
12. Pengguna melihat hasil dan edukasi terkait.

## 4. Alur Admin

1. Admin login dengan akun yang memiliki role terotorisasi.
2. Backend memverifikasi role dan izin untuk setiap endpoint.
3. Dashboard mengambil data agregat dengan pagination/range tanggal.
4. Detail responden hanya dapat diakses sesuai izin.
5. Ekspor membutuhkan izin khusus, filter eksplisit, dan audit log.
6. Data agregat menggunakan perlindungan terhadap kelompok kecil.

## 5. Struktur Kode yang Disarankan

```text
src/
  app/
  components/
  pages/
    public/
    auth/
    user/
    admin/
  features/
    screening/
    ttd/
    education/
    profile/
  lib/
    supabase/
    api/
    validation/

functions/
  api/
    screening/
    ttd/
    admin/
    ai/

server/
  screening/
    engine.ts
    validators.ts
    result_generator.ts
    rules/
      respondent_rules.ts
      symptom_rules.ts
      dietary_rules.ts
      menstrual_ttd_rules.ts
      hb_rules.ts
  ai/
    tokenharbor.ts
    prompts.ts
    output_schema.ts
  security/
    authorization.ts
    rate_limit.ts
    audit.ts
```

Sesuaikan struktur aktual dengan konvensi Cloudflare/Vite yang dipilih; jangan membuat dua implementasi mesin aturan yang berbeda.

## 6. Prinsip API

Contoh endpoint konseptual:
- `POST /api/screenings` — membuat sesi dan menyimpan jawaban.
- `GET /api/screenings` — daftar riwayat milik pengguna.
- `GET /api/screenings/:id` — detail sesi milik pengguna.
- `POST /api/screenings/:id/explanation` — meminta penjelasan AI bila belum tersedia.
- `GET /api/ttd` — jadwal/log milik pengguna.
- `POST /api/ttd/logs` — mencatat checklist.
- `GET /api/admin/overview` — statistik admin.
- `GET /api/admin/respondents` — daftar responden dengan pagination.
- `GET /api/admin/screenings/:id` — detail jika berwenang.
- `POST /api/admin/exports` — ekspor tercatat.

Endpoint final wajib menggunakan autentikasi, validasi skema, otorisasi, dan rate limiting sesuai risiko.

## 7. Keandalan dan Kegagalan

- Database gagal: tampilkan pesan aman, jangan mengklaim data tersimpan.
- AI timeout/429/5xx: tampilkan hasil aturan dan fallback.
- AI output tidak valid: buang output AI, jangan mengubah hasil aturan.
- Duplikasi submit: gunakan idempotency key atau strategi deduplikasi.
- Jaringan terputus: jangan menampilkan status sukses sebelum server mengonfirmasi.
- Simpan timestamp server dan zona waktu secara konsisten (UTC di database, lokal di UI).

## 8. Kinerja

- Query dengan indeks yang sesuai.
- Pagination untuk tabel admin dan riwayat.
- Hindari pemanggilan LLM berulang untuk hasil yang sama.
- Simpan penjelasan AI setelah validasi; cache berdasarkan hasil dan versi prompt.
- Terapkan rate limit per akun/IP sesuai kebijakan.
- Uji 40 pengguna aktif bersamaan dengan campuran aktivitas: login, membuka edukasi, submit kuesioner, membaca hasil, mencatat TTD.

## 9. Deployment

- GitHub sebagai repositori.
- Environment terpisah untuk development dan production.
- Cloudflare Pages/Workers untuk frontend dan API.
- Supabase project untuk database/auth.
- TokenHarbor secret hanya pada environment server.
- Migrasi database terkontrol.
- Verifikasi paket gratis dan batas layanan sebelum rilis.
- Domain gratis subdomain provider dapat digunakan untuk tahap awal; domain kustom opsional.
