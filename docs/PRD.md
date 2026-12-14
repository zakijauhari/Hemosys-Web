# HEMOSYS — Product Requirements Document

**Nama:** HEMOSYS (Hemoglobin Monitoring & Screening System)  
**Versi dokumen:** 1.0-draft  
**Status:** Blueprint implementasi; aturan klinis dan materi kesehatan wajib ditinjau tenaga medis sebelum peluncuran publik.

## 1. Ringkasan Produk

HEMOSYS adalah platform web edukasi dan skrining awal risiko anemia untuk remaja putri, dengan sasaran utama usia 12–15 tahun. Platform menyediakan kuesioner SIRANI 20 pertanyaan, hasil berbasis aturan yang transparan, penjelasan edukatif berbantuan LLM, materi edukasi, pencatatan konsumsi Tablet Tambah Darah (TTD), serta dashboard administrator.

HEMOSYS **bukan alat diagnosis**, tidak menggantikan pemeriksaan Hb atau konsultasi tenaga kesehatan, dan tidak boleh menyatakan pengguna menderita anemia hanya dari jawaban kuesioner.

## 2. Tujuan

- Meningkatkan pemahaman remaja putri tentang anemia, gizi, menstruasi, dan TTD.
- Memfasilitasi skrining awal faktor/keluhan yang perlu diperhatikan.
- Menyimpan riwayat skrining dan checklist TTD bagi pengguna terdaftar.
- Memberikan administrator gambaran agregat dan akses terotorisasi ke data respons.
- Menghasilkan penjelasan yang mudah dipahami tanpa membiarkan LLM mengubah hasil mesin aturan.

## 3. Pengguna dan Skala

- Pengunjung publik: dapat membaca landing page dan materi publik.
- Pengguna terdaftar: mengisi skrining, melihat riwayat, mengelola checklist TTD dan profil.
- Administrator: mengelola konten dan melihat data sesuai kewenangan.
- Sasaran usia utama: 12–15 tahun.
- Registrasi: terbuka bagi pengguna yang memenuhi alur persetujuan dan pemberitahuan privasi yang ditetapkan.
- Target awal kapasitas: 150 akun terdaftar dan 40 pengguna aktif bersamaan. Target ini harus dibuktikan melalui uji beban, bukan dianggap sebagai jaminan otomatis.

## 4. Prinsip Produk dan Batasan

1. Kuesioner SIRANI 20 pertanyaan dipertahankan sesuai dokumen sumber `kuesioner sirani 1.docx`.
2. Tidak boleh mengubah redaksi, urutan, opsi, atau makna pertanyaan tanpa persetujuan tenaga medis pemilik instrumen.
3. Jawaban kosong, tidak tahu, tidak ingat, belum menstruasi, dan tidak berlaku harus dibedakan; jangan otomatis dikonversi menjadi jawaban negatif.
4. Mesin aturan menghasilkan temuan/faktor yang teridentifikasi, bukan diagnosis.
5. LLM hanya menjelaskan hasil terstruktur yang telah dihasilkan mesin aturan.
6. Bila layanan AI gagal, hasil berbasis aturan tetap tersedia dengan teks fallback yang telah disetujui.
7. Jangan menyimpulkan anemia dari gejala, pola makan, BMI, berat badan, tinggi badan, atau LILA.
8. Hasil Hb hanya dapat ditafsirkan bila data valid dan aturan referensi telah disetujui tenaga medis.
9. Karena sasaran mencakup anak/minor, alur persetujuan wali, perlindungan data anak, dan kepatuhan hukum harus ditinjau sebelum rilis.

## 5. Ruang Lingkup Fitur

### 5.1 Landing page publik
- Pengenalan HEMOSYS dan batasan skrining.
- Informasi anemia dan edukasi gizi.
- Pratinjau fitur skrining, edukasi, dan TTD.
- CTA daftar/masuk.
- Footer berisi kebijakan privasi, kontak pengelola, dan penafian.

### 5.2 Autentikasi dan persetujuan
- Registrasi, login, logout, reset kata sandi.
- Persetujuan dan pemberitahuan privasi yang sesuai usia.
- Mekanisme persetujuan orang tua/wali sesuai hasil tinjauan hukum dan institusi.
- Verifikasi email dapat diaktifkan sesuai konfigurasi.
- Jangan mengumpulkan data identitas berlebihan.

### 5.3 Dashboard pengguna
- Ringkasan skrining terakhir.
- Tombol mulai skrining.
- Ringkasan checklist TTD.
- Materi edukasi yang direkomendasikan.
- Riwayat skrining.

### 5.4 Skrining SIRANI
- Menampilkan 20 pertanyaan dalam urutan dan kelompok sumber.
- Validasi jenis dan rentang input.
- Pertanyaan 19 dan 20 opsional sesuai petunjuk sumber.
- Simpan sesi, jawaban, versi kuesioner, dan versi mesin aturan.
- Tampilkan hasil dengan bahasa non-diagnostik.
- Beri kesempatan meninjau jawaban sebelum submit bila sesuai rancangan UX.

### 5.5 Hasil skrining
- Menampilkan faktor/keluhan yang teridentifikasi.
- Menjelaskan data yang belum tersedia.
- Memisahkan temuan kuesioner dari hasil pemeriksaan Hb.
- Menampilkan edukasi dan saran tindak lanjut yang telah disetujui.
- Tidak menampilkan kategori risiko numerik atau ambang skor sebelum tervalidasi.
- Menampilkan penafian bahwa hasil bukan diagnosis.

### 5.6 Edukasi
- Artikel, poster, infografik, dan materi visual.
- Topik dapat meliputi anemia, sumber zat besi, pola makan seimbang, vitamin C, kebiasaan minum teh/kopi berdekatan dengan makan, menstruasi, dan TTD.
- Konten harus memiliki sumber, tanggal tinjau, status persetujuan, dan penanggung jawab.
- Poster yang diberikan pemilik proyek menjadi referensi visual; penggunaan final harus memperhatikan hak penggunaan dan keterbacaan.

### 5.7 Checklist TTD
- Pengguna dapat mengatur pengingat/jadwal sesuai program yang berlaku.
- Catat tanggal konsumsi dan status checklist.
- Tampilkan riwayat dan ringkasan kepatuhan.
- Jadwal, frekuensi, dosis, dan instruksi harus mengikuti pedoman resmi terkini serta arahan tenaga kesehatan; jangan menetapkan sendiri aturan klinis.
- Jangan menyarankan menggandakan konsumsi untuk mengganti jadwal yang terlewat.
- Checklist adalah pencatatan, bukan resep atau instruksi medis.

### 5.8 Profil dan riwayat
- Perbarui data profil yang diperbolehkan.
- Lihat riwayat skrining dan TTD milik sendiri.
- Fasilitas permintaan penghapusan akun/data sesuai kebijakan.
- Pengguna hanya dapat mengakses datanya sendiri.

### 5.9 Dashboard administrator
- Statistik jumlah akun, pengguna yang pernah skrining, jumlah sesi, tren waktu, distribusi temuan, dan kelompok usia bila aman ditampilkan.
- Daftar responden dengan pencarian/filter terbatas.
- Detail jawaban Q1–Q20 dan hasil per sesi sesuai izin.
- Ekspor CSV/XLSX dengan otorisasi, pencatatan audit, dan minimisasi data.
- Kelola konten edukasi.
- Kelola akun admin/role oleh admin berwenang.
- Audit log akses data sensitif dan ekspor.
- Statistik kelompok kecil harus disembunyikan/digabung untuk mengurangi risiko identifikasi ulang.

## 6. Kebutuhan Nonfungsional

- Mobile-first, responsif untuk ponsel, tablet, desktop.
- Bahasa utama: Indonesia, ramah usia 12–15.
- HTTPS wajib.
- RLS dan kontrol akses diuji.
- Token API tidak pernah dikirim ke browser.
- Pagination untuk daftar admin; hindari memuat seluruh data sekaligus.
- Rate limit dan timeout untuk AI.
- Target awal 40 concurrent users diuji dengan skenario realistis.
- Aplikasi tetap berfungsi jika AI tidak tersedia.
- Backup, retensi, pemulihan, dan penghapusan data harus ditetapkan.

## 7. Teknologi Acuan

- Frontend: React + Vite + TypeScript.
- Styling: Tailwind CSS.
- Hosting: Cloudflare Pages; API/server-side functions melalui Cloudflare Workers/Pages Functions.
- Database dan autentikasi: Supabase PostgreSQL + Supabase Auth.
- AI: TokenHarbor melalui endpoint kompatibel OpenAI, hanya dari backend.
- Version control: GitHub.
- Ekspor: CSV dan XLSX.

Semua layanan perlu diverifikasi terhadap paket gratis, kuota, kebijakan, dan batas terkini sebelum implementasi/deployment. Biaya Rp0 tidak dijamin; pemakaian di luar free tier dapat menimbulkan biaya. Jangan mengaktifkan layanan berbayar tanpa persetujuan pemilik proyek.

## 8. Kriteria Penerimaan

- Semua 20 pertanyaan sama dengan instrumen sumber.
- Pertanyaan opsional tetap dapat dilewati sesuai petunjuk.
- Jawaban tersimpan dan dapat dibuka kembali oleh pemilik akun.
- Mesin aturan deterministik dan memiliki pengujian untuk setiap aturan.
- LLM tidak dapat mengubah flag, kategori, atau hasil Hb.
- Kegagalan AI tidak menggagalkan penyelesaian skrining.
- Pengguna tidak dapat mengakses data pengguna lain.
- Pengguna biasa tidak dapat mengakses dashboard admin.
- Ekspor admin tercatat di audit log.
- Hasil tidak mengklaim diagnosis anemia.
- Uji beban menunjukkan target 40 pengguna aktif bersamaan dapat dilayani pada konfigurasi yang diuji.

## 9. Di Luar Ruang Lingkup Versi Awal

- Diagnosis anemia.
- Rekomendasi obat atau dosis personal.
- Prediksi klinis berbasis machine learning.
- Integrasi rekam medis atau laboratorium otomatis.
- Chatbot medis bebas yang memberi keputusan klinis.
- Pembayaran, langganan, atau fitur komersial.

## 10. Risiko dan Ketergantungan

- Validitas interpretasi kuesioner dan aturan harus ditinjau tenaga medis.
- Pedoman TTD dan ambang Hb harus diverifikasi terhadap sumber resmi terkini.
- Perlindungan data anak dan persetujuan wali memerlukan tinjauan institusi/hukum.
- Kuota layanan gratis dapat berubah.
- LLM dapat menghasilkan informasi keliru; output harus dibatasi, divalidasi, dan memiliki fallback.
