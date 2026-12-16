# HEMOSYS — Clinical Evidence Base

**Versi:** 1.5 (Stage 6.3.1 — AI-proposed implementation baseline)  
**Tanggal akses sumber:** 16 Desember 2026  
**Status:** dokumen desain, bukan protokol klinis final dan bukan bukti validasi klinis.
**Snapshot Stage 6.2.2:** PARTIAL — cutoff Hb terverifikasi; kategori, TTD, dan
protokol rujukan belum disetujui. Addendum 16 Desember 2026 memperbarui sebagian evidence TTD, pengukuran Hb, dan perlindungan remaja; persetujuan klinis tetap belum ada.  
**Persiapan review Stage 6.2.4:** 34 keputusan ada di
`CLINICAL_DECISION_WORKSHEET.md`; format review di `CLINICAL_REVIEW_LOG.md`.
Dokumen ini tidak menambahkan persetujuan klinis.  
**Konsolidasi Stage 6.2.5:** telaah AI atas 34 ID tetap berstatus rekomendasi
AI, bukan keputusan klinis. Seluruh status tenaga kesehatan tetap
`PENDING_CLINICAL_REVIEW`; lihat worksheet §13 dan log §7.

**Stage 6.3.1:** disposition AI final ada di worksheet §14; addendum evidence
ada di §9. Status perencanaan menjadi
`PARTIALLY_READY_FOR_RULE_ENGINE_IMPLEMENTATION`, bukan persetujuan klinis.

## 1. Tujuan dan Batas

Dokumen ini mengumpulkan dasar ilmiah untuk skrining awal risiko anemia dan
audit kuesioner SIRANI. Dokumen ini:
- tidak menetapkan diagnosis;
- tidak membuat skor/bobot arbitrer;
- membedakan pedoman resmi, penelitian, dan inferensi pengembang;
- menandai setiap keputusan yang masih memerlukan persetujuan tenaga kesehatan.

## 2. Daftar Sumber

| ID | Judul | Institusi/Penulis | Tahun | Tipe | URL | Catatan |
|---|---|---|---|---|---|---|
| S1 | Guideline on haemoglobin cutoffs to define anaemia in individuals and populations | WHO | 2024 | Pedoman resmi | https://www.who.int/publications/i/item/9789240088542 | Pembaruan cutoff Hb; faktor penyesuaian dan populasi dibahas |
| S2 | Haemoglobin concentrations for the diagnosis of anaemia and assessment of severity | WHO | 2011 | Dokumen teknis | https://www.who.int/publications/i/item/WHO-NMH-NHD-MNM-11.1 | Cutoff dan tingkat keparahan klasik |
| S3 | Anaemia (fact sheet) | WHO | 2025 (10 Feb) | Fact sheet resmi | https://www.who.int/news-room/fact-sheets/detail/anaemia | Gejala, penyebab, diet, teh/kopi, menstruasi berat, suplemen |
| S4 | BMI-for-age (5–19 years) | WHO | 2007 (referensi pertumbuhan) | Referensi pertumbuhan resmi | https://www.who.int/tools/growth-reference-data-for-5to19-years/indicators/bmi-for-age | Cutoff z-score remaja, bukan IMT dewasa |
| S5 | Heavy menstrual bleeding: assessment and management (NG88) | NICE | 2018, diperbarui 7 Juli 2026 | Pedoman klinis | https://www.nice.org.uk/guidance/ng88 | Definisi HMB berbasis gangguan kualitas hidup; FBC untuk semua perempuan dengan HMB; bukan pedoman khusus remaja |
| S6 | Cegah Stunting Sejak Dini, Menkes Ajak Remaja Putri Rutin Minum TTD | Kemenkes RI | 2022 | Rilis resmi, bukan pedoman klinis | https://www.kemkes.go.id/id/cegah-stunting-sejak-dini-menkes-ajak-remaja-putri-rutin-minum-ttd | Pernyataan program: periksa Hb 6–12 bulan; Hb <12 → TTD; tidak menetapkan dosis/jadwal |
| S7 | Implementasi Transformasi Layanan Primer, Kemenkes Gelar Pemberian Tablet Tambah Darah di Kabupaten Bogor | Kemenkes RI | 2022 | Rilis resmi, bukan pedoman klinis | https://www.kemkes.go.id/id/implementasi-transformasi-layanan-primer-kemenkes-gelar-pemberian-tablet-tambah-darah-di-kabupaten-bogor | Program TTD untuk siswi SMP/SMA; tidak menetapkan dosis/jadwal |
| S8 | Peraturan Menteri Kesehatan Nomor 88 Tahun 2014 tentang Standar Tablet Tambah Darah bagi Wanita Usia Subur dan Ibu Hamil | Kemenkes RI | 2014 | Regulasi; halaman metadata JDIH resmi menyatakan Berlaku | https://jdih.kemkes.go.id/documents/peraturan-menteri-kesehatan-nomor-88-tahun-2014 | Metadata, judul, nomor, tanggal, status berlaku terverifikasi; isi teknis penuh belum berhasil diekstrak/diperiksa |

S9–S16 dirinci pada addendum §8; tabel di atas mempertahankan S1–S8 sebagai
snapshot Stage 6.2.2.

Catatan akses:
- S1 PDF berhasil diunduh dari IRIS; Tabel 3 memuat cutoff dan severity.
- S2 PDF berhasil diunduh; Tabel 1 memuat cutoff dan severity.
- S3 halaman resmi berhasil dibuka; bagian symptoms, causes, self-care.
- S4 halaman resmi berhasil dibuka; cutoffs z-score 5–19 tahun.
- S5 halaman resmi dan PDF berhasil dibuka; definisi HMB dan FBC.
- S6/S7 halaman resmi Kemenkes berhasil dibuka; **rilis berita, bukan pedoman**.
- S8 menyediakan metadata resmi dan status “Berlaku”; isi teknis penuh belum
  berhasil diekstrak/diperiksa. Dosis/jadwal terapi TTD tetap `BLOCKED`.
- Pencarian awal Stage 6.2.2 tidak menemukan pedoman Indonesia lain untuk
  pemeriksaan/penanganan anemia remaja. Addendum §8 kemudian menemukan
  S9/S10/S16; temuan itu tidak otomatis menjadi protokol HEMOSYS atau
  persetujuan klinis.

## 3. Ringkasan Bukti

### 3.0 Rekomendasi Kunci yang Berhasil Diverifikasi

| Sumber | Bagian/rekomendasi | Aturan HEMOSYS | Batas |
|---|---|---|---|
| S1 | Tabel 2: anak 12–14 tahun nonpregnant girls <120 g/L; perempuan 15–65 nonpregnant <120 g/L | R-HB-001 | Hanya nonpregnant; perlu data kehamilan |
| S1 | Tabel 3: severity 110–119 / 80–109 / <80 g/L untuk 12–14 girls dan nonpregnant 15–65 | R-HB-002 | Bukan penentu triage/rujukan |
| S1 | Tabel 4–5: koreksi elevasi dan merokok | Keterbatasan interpretasi | Data elevasi/merokok tidak dikumpulkan |
| S2 | Tabel 1: cutoff dan severity yang sama | Konfirmasi R-HB-001/002 | Pedoman lama; S1 2024 tetap mempertahankan |
| S3 | Gejala umum tidak spesifik; HMB dapat menyebabkan anemia; teh/kopi menghambat absorpsi; Hb normal tidak menyingkirkan defisiensi besi | R-SYM-001–003, R-DIET-004, R-MEN-002, R-HB-003 | Asosiasi, bukan diagnosis; Q7 konsentrasi tidak disebut |
| S4 | Overweight >+1SD; obesity >+2SD; thinness <-2SD; severe thinness <-3SD (5–19 tahun) | R-ANT-001 | Butuh usia, jenis kelamin, dan z-score; bukan bukti anemia |
| S5 | HMB = perdarahan berlebihan yang mengganggu kualitas hidup; FBC untuk semua perempuan dengan HMB | R-MEN-002, REC-CARE-002 | Bukan definisi Q15; bukan pedoman remaja |
| S6 | Pernyataan Menkes: periksa Hb 6–12 bulan; Hb <12 → TTD | Konteks program | Rilis berita; bukan dosis/jadwal |
| S7 | Program TTD untuk siswi SMP/SMA | Konteks program | Rilis berita; bukan dosis/jadwal |

### 3.1 Definisi dan cutoff Hb
- Anemia adalah kondisi kadar hemoglobin di bawah ambang yang ditetapkan
  berdasarkan usia, jenis kelamin, dan status fisiologis (S1, S3).
- S1 (2024) menetapkan **<120 g/L** untuk anak perempuan 12–14 tahun
  nonpregnant dan perempuan 15–65 tahun nonpregnant. S2 (2011) memakai cutoff
  yang sama sehingga **konsisten** untuk populasi ini.
- Tingkat keparahan yang berhasil diverifikasi pada S1 (2024) dan S2 (2011):
  ringan 110–119 g/L, sedang 80–109 g/L, berat <80 g/L untuk 12–14 tahun
  perempuan dan perempuan 15–65 nonpregnant.
- **Kehamilan belum diketahui dari kuesioner.** S1 memakai <110 g/L untuk
  trimester pertama/ketiga dan <105 g/L untuk trimester kedua; asumsi “tidak
  hamil” saat ini tidak didukung data. Ini harus
  diselesaikan sebelum R-HB-001 dipakai.
- **Usia belum dibatasi 12–15 tahun di validasi.** S1 memakai <115 g/L untuk
  anak 5–11 tahun. Bila responden berusia <12 tahun, cutoff <120 g/L tidak
  berlaku.
- S1 juga menyediakan koreksi elevasi dan merokok; kuesioner tidak
  mengumpulkan keduanya, sehingga interpretasi harus menyatakan keterbatasan.
- Hb normal **tidak menjamin** tidak ada defisiensi besi; anemia adalah
  indikator dan gejala dari kondisi yang mendasari (S3).
- **Satuan:** Q19 memakai g/dL; cutoff S1/S2 memakai g/L. Konversi wajib
  `g/dL × 10 = g/L` (contoh 12.0 g/dL = 120 g/L). Jangan membandingkan
  `hb_g_dl` langsung dengan 120.

### 3.2 Faktor risiko dan penyebab
- Kelompok paling rentan mencakup anak, perempuan menstruasi, dan remaja putri
  (S3).
- Penyebab dapat berupa defisiensi nutrisi (terutama zat besi), asupan/absorpsi
  tidak adekuat, infeksi, inflamasi, penyakit kronis, kondisi ginekologi, dan
  kelainan sel darah merah (S3).
- Kehilangan darah menstruasi yang terus-menerus dapat menyebabkan anemia (S3).
  NICE NG88 menegaskan menstruasi berat memengaruhi kualitas hidup dan perlu
  asesmen (S5).

### 3.3 Gejala
- Gejala umum anemia tidak spesifik: lelah, pusing/light-headed, tangan/kaki
  dingin, sakit kepala, sesak saat aktivitas (S3).
- Gejala anemia berat dapat mencakup pucat, napas dan detak jantung cepat,
  pusing saat berdiri, mudah memar (S3).
- Q4 (lelah), Q5 (lemas/kurang bertenaga), dan Q6 (pusing/sakit kepala)
  sejalan dengan gejala tidak spesifik S3. **Q7 (sulit konsentrasi) tidak
  disebut sebagai gejala anemia pada S3**; hubungannya hanya mungkin sebagai
  dampak umum pada performa sekolah dan tidak spesifik. Q7 harus
  `DEVELOPER_PROPOSED`, bukan evidence-supported.
- Q4–Q7 saling tumpang tindih. Jangan menjumlahkannya sebagai bukti independen;
  klaster gejala hanya sinyal untuk percakapan, bukan diagnosis.
- Karena tidak spesifik, gejala kuesioner **tidak boleh** dianggap bukti
  diagnosis atau menyingkirkan anemia (S3).

### 3.4 Nutrisi dan absorpsi
- Zat besi dari makanan kaya besi (daging merah tanpa lemak, ikan, unggas,
  kacang-kacangan, sereal fortifikasi, sayuran hijau) didukung vitamin C
  (buah/sayur) (S3).
- Teh, kopi, kakao, dan kalsium memperlambat absorpsi besi bila dikonsumsi
  bersama makanan kaya besi (S3).
- Frekuensi konsumsi dalam kuesioner hanya menggambarkan pola yang dilaporkan,
  bukan asupan zat besi aktual. Q8 (protein hewani) adalah indikator tidak
  langsung sumber besi heme; Q9/Q10 bukan ukuran status besi; Q11/Q12 adalah
  pola risiko, bukan diagnosis gangguan makan; Q13 hanya arah penghambatan
  absorpsi, bukan dosis.

### 3.5 TTD dan suplemen
- S3 hanya menyatakan suplemen diberikan bila tenaga kesehatan
  merekomendasikan; S3 tidak menetapkan dosis/jadwal untuk remaja Indonesia.
- S6 (rilis Kemenkes 2022) menyatakan pemeriksaan Hb minimal 6–12 bulan sekali
  dan Hb <12 → TTD; S7 menyatakan program TTD untuk siswi SMP/SMA. Ini adalah
  **pernyataan program**, bukan pedoman klinis dan bukan dasar dosis.
- S8 (Permenkes 88/2014) metadata/status “Berlaku” terverifikasi; isi teknis
  penuh belum diperiksa. **Dosis/jadwal terapi TTD tetap `BLOCKED`.** Regimen
  pencegahan program S9 bukan dasar resep atau rekomendasi individual.
- Yang dapat disimpulkan dari Q16/Q17 hanya riwayat penerimaan dan kepatuhan
  yang dilaporkan; bukan status besi, bukan alasan anemia.

### 3.6 Antropometri
- Interpretasi IMT remaja harus memakai referensi **BMI-for-age** menurut umur
  dan jenis kelamin, bukan cutoff IMT dewasa (S4).
- Kategori referensi WHO: severe thinness < -3 SD, thinness < -2 SD,
  overweight > +1 SD, obesity > +2 SD (S4).
- IMT/LILA tidak boleh dipakai sendirian untuk menyimpulkan anemia.
- **LILA:** tidak ditemukan cutoff WHO khusus remaja 12–15 tahun pada sumber
  yang diverifikasi. LILA hanya boleh menjadi data pengukuran/rujukan
  profesional, bukan kesimpulan status gizi atau anemia.

### 3.7 Keterbatasan Hb dan pemeriksaan
- Hasil Hb perlu validasi angka, satuan, tanggal, dan konteks pemeriksaan.
- Hb tanpa tanggal/konteks tidak boleh dianggap hasil terkini. Batas “terkini”
  belum disetujui; S6 menyebut 6–12 bulan sebagai saran program, bukan
  definisi klinis.
- Nilai Hb harus masuk rentang biologis yang wajar. Sebelum Stage 6.3.3,
  validasi hanya menolak non-positif/>10000 sehingga 120 g/dL (maksud 120 g/L)
  dapat lolos. Stage 6.3.3 menambahkan penjaga satuan teknis: nilai tiga digit
  g/dL (≥100) dikarantina sebagai kemungkinan input g/L tanpa menetapkan batas
  atas klinis universal.
- Perbedaan pedoman antar sumber harus dicatat; HEMOSYS memakai pedoman yang
  akan disetujui tenaga kesehatan.

### 3.8 Tanda bahaya/rujukan
- WHO menyebut gejala berat anemia (S3), tetapi kuesioner SIRANI tidak memuat
  pertanyaan tanda bahaya eksplisit (mis. pingsan, nyeri dada, sesak berat).
- S1/S2 menetapkan **severity**, bukan protokol kegawatan. Hb <80 g/L adalah
  anemia berat, tetapi apakah “urgent” bergantung pada konteks klinis.
- Protokol triage/rujukan segera **belum ditetapkan** dan ditandai
  `NEEDS_CLINICAL_REVIEW`. Jangan membuat kondisi darurat hanya dari kombinasi
  gejala tidak spesifik.

## 4. Audit Sumber Kuesioner SIRANI (20 Pertanyaan)

Sumber utama: `kuesioner sirani 1.docx`. Redaksi/opsi/urutan tidak diubah.

### Bagian A — Data Responden

| Q | Redaksi sumber | Opsi sumber | Tujuan | Dapat disimpulkan | Tidak dapat disimpulkan | Relevansi anemia | Kategori | Relasi | Validasi |
|---|---|---|---|---|---|---|---|---|---|
| 1 | Usia kamu saat ini | angka tahun | Konteks usia/interpretasi | Kelompok usia, relevansi cutoff Hb | Diagnosis, status gizi | Menentukan ambang Hb & referensi antropometri | Informasi pendukung | Q3, Q19, Q20 | Angka wajar; batas final perlu persetujuan |
| 2 | Apakah kamu sudah mengalami menstruasi | Ya / Belum | Status menstruasi | Perlu/tidaknya interpretasi Q14–Q15 | Ada tidaknya anemia | Menstruasi = jalur kehilangan darah | Informasi pendukung | Q3, Q14, Q15 | Konsisten dengan Q3/Q14/Q15 |
| 3 | Kapan pertama kali kamu mengalami menstruasi | Belum menstruasi / angka tahun | Usia menarche | Konteks perkembangan | Diagnosis | Tidak langsung; konteks | Informasi pendukung | Q2, Q14, Q15 | Q2=Belum → Q3=Belum menstruasi |

### Bagian B — Keluhan yang Dirasakan (dalam 1 bulan terakhir)

| Q | Redaksi sumber | Opsi sumber | Tujuan | Dapat disimpulkan | Tidak dapat disimpulkan | Relevansi anemia | Kategori | Relasi | Validasi |
|---|---|---|---|---|---|---|---|---|---|
| 4 | Merasa cepat lelah saat kegiatan sehari-hari | Tidak pernah / Kadang-kadang / Sering | Keluhan kelelahan | Kelelahan dilaporkan | Diagnosis; kadar Hb | Gejala tidak spesifik | Keluhan subjektif | Q5–Q7, Q14 | Jangan double count dengan Q5 |
| 5 | Merasa lemas atau kurang bertenaga | Tidak pernah / Kadang-kadang / Sering | Keluhan kelemahan | Kelemahan dilaporkan | Diagnosis | Gejala tidak spesifik | Keluhan subjektif | Q4, Q6, Q7 | Satu klaster dengan Q4 |
| 6 | Sering merasa pusing atau sakit kepala | Tidak pernah / Kadang-kadang / Sering | Keluhan pusing/sakit kepala | Keluhan dilaporkan | Diagnosis | Gejala tidak spesifik | Keluhan subjektif | Q4, Q5, Q7 | Bukan bukti anemia |
| 7 | Sulit berkonsentrasi saat belajar/beraktivitas | Tidak pernah / Kadang-kadang / Sering | Keluhan konsentrasi | Keluhan dilaporkan | Diagnosis | Gejala tidak spesifik | Keluhan subjektif | Q4–Q6 | Bukan bukti anemia |

### Bagian C — Kebiasaan Makan dan Minum

| Q | Redaksi sumber | Opsi sumber | Tujuan | Dapat disimpulkan | Tidak dapat disimpulkan | Relevansi anemia | Kategori | Relasi | Validasi |
|---|---|---|---|---|---|---|---|---|---|
| 8 | Frekuensi lauk protein hewani (ikan, ayam, daging, telur) | Setiap hari / 3–6 kali seminggu / 1–2 kali seminggu / Jarang/tidak pernah | Pola protein hewani | Frekuensi dilaporkan | Asupan besi aktual | Sumber besi heme | Faktor nutrisi | Q9–Q13 | Bukan ukuran asupan |
| 9 | Frekuensi sayuran | Sama Q8 | Pola sayur | Frekuensi dilaporkan | Kadar besi | Sumber zat besi non-heme | Faktor nutrisi | Q8, Q10 | Bukan diagnosis |
| 10 | Frekuensi buah | Sama Q8 | Pola buah | Frekuensi dilaporkan | Kadar besi | Vitamin C membantu absorpsi | Faktor nutrisi | Q8–Q9 | Bukan diagnosis |
| 11 | Sering melewatkan makan utama | Tidak pernah / Kadang-kadang / Sering | Pola makan teratur | Melewatkan makan dilaporkan | Asupan gizi | Dapat memengaruhi asupan | Faktor risiko/nutrisi | Q8–Q13 | Tidak menetapkan defisiensi |
| 12 | Pernah membatasi makan berlebihan untuk menurunkan BB | Ya / Tidak | Perilaku makan | Pembatasan dilaporkan | Gangguan makan | Bisa menurunkan asupan besi | Faktor risiko | Q8–Q11 | Perlu kehati-hatian |
| 13 | Frekuensi teh/kopi berdekatan waktu makan | Tidak pernah / Kadang-kadang / Sering | Kebiasaan minum | Kebiasaan dilaporkan | Kadar besi | Teh/kopi menghambat absorpsi besi (S3) | Faktor risiko | Q8–Q12 | Sumber resmi mendukung arah, bukan dosis |

### Bagian D — Menstruasi dan TTD

| Q | Redaksi sumber | Opsi sumber | Tujuan | Dapat disimpulkan | Tidak dapat disimpulkan | Relevansi anemia | Kategori | Relasi | Validasi |
|---|---|---|---|---|---|---|---|---|---|
| 14 | Menstruasi biasanya teratur | Ya / Tidak / Tidak tahu / Belum menstruasi | Pola menstruasi | Keteraturan dilaporkan | Penyebab perdarahan | Menstruasi tidak teratur = konteks | Faktor menstruasi | Q2–Q3, Q15 | Q2=Belum → belum menstruasi |
| 15 | Darah lebih banyak/lebih lama dari biasanya | Ya / Tidak / Tidak tahu / Belum menstruasi | Perubahan perdarahan | Perubahan dilaporkan | Volume darah/ferritin | Perdarahan berat → risiko anemia (S3, S5) | Faktor menstruasi | Q14, Q2–Q3 | Subjektif; bukan diagnosis menoragia |
| 16 | Pernah menerima TTD dari sekolah/faskes | Ya / Tidak / Tidak ingat | Riwayat TTD | Riwayat dilaporkan | Kepatuhan | Konteks program TTD | Riwayat suplementasi | Q17 | Jangan ubah ke Q17 |
| 17 | Seberapa sering minum TTD sesuai anjuran | Selalu/rutin / Kadang-kadang / Tidak pernah diminum / Belum pernah menerima TTD | Kepatuhan TTD | Kepatuhan dilaporkan | Penyebab anemia | Konteks intervensi | Riwayat suplementasi | Q16 | Cek konsistensi Q16/Q17 |

### Bagian E — Pemeriksaan Kesehatan

| Q | Redaksi sumber | Opsi sumber | Tujuan | Dapat disimpulkan | Tidak dapat disimpulkan | Relevansi anemia | Kategori | Relasi | Validasi |
|---|---|---|---|---|---|---|---|---|---|
| 18 | Pernah menjalani pemeriksaan Hb | Ya / Tidak / Tidak ingat | Riwayat pemeriksaan | Ada/tidak pemeriksaan | Status Hb | Menentukan interpretasi Hb | Bukti objektif/riwayat | Q19 | Q18=no/unknown → Q19 tidak terkonfirmasi |
| 19 | Hasil Hb dan tanggal | angka g/dL + tanggal | Hasil objektif | Nilai Hb + tanggal valid | Kadar besi, diagnosis | Bukti objektif utama | Bukti objektif | Q1, Q18 | Validasi satuan/angka/tanggal |
| 20 | Berat, tinggi, LILA | numerik opsional | Pengukuran petugas | IMT/LILA (referensi remaja) | Anemia | Tidak langsung | Informasi antropometri | Q1 | Butuh usia/jenis kelamin; bukan bukti anemia |

Catatan audit: Q1–Q18 wajib; Q19/Q20 opsional. Q19 adalah g/dL, bukan g/L.
Q7 tidak didukung S3 sebagai gejala anemia. Q15 bukan alat diagnosis HMB.
Q20/LILA tidak dapat disimpulkan tanpa referensi usia/jenis kelamin.

## 5. Perbandingan Implementasi Frontend dengan Sumber

**Status Stage 6.2.1:** implementasi sudah diselaraskan dengan dokumen sumber;
tabel berikut mencatat ketidaksesuaian lama yang telah diperbaiki.

| Q | Sumber | Implementasi saat ini | Dampak |
|---|---|---|---|
| 4 | Kelelahan (1 bulan) | Kelelahan/lemah (3 bulan) | Redaksi & timeframe berbeda |
| 5 | Lemas/kurang bertenaga | Pusing | Pertanyaan bergeser |
| 6 | Pusing/sakit kepala | Pucat | Pertanyaan bergeser |
| 7 | Sulit konsentrasi | Sulit konsentrasi (3 bulan) | Timeframe berbeda |
| 8 | Protein hewani | Makanan pokok/karbohidrat | Pertanyaan bergeser |
| 9 | Sayuran | Protein hewani | Pertanyaan bergeser |
| 10 | Buah | Sayuran berdaun hijau | Pertanyaan bergeser |
| 11 | Melewatkan makan utama | Teh/kopi saat makan | Pertanyaan bergeser |
| 12 | Membatasi makan | Konsumsi TTD | Pertanyaan bergeser |
| 13 | Teh/kopi | Suplemen zat besi selain TTD | Pertanyaan bergeser |
| 14 | Menstruasi teratur | Menstruasi teratur (3 bulan) | Timeframe berbeda |
| 15 | Darah lebih banyak/lama | Menstruasi > 7 hari | Definisi berbeda |
| 16–20 | Sesuai | Sesuai (redaksi teknis sedikit berbeda) | Relatif sesuai |

**Tindak lanjut:** kuesioner frontend kini mengikuti sumber (20 pertanyaan,
opsi, urutan, lima bagian). Rule engine tetap belum diimplementasikan karena
persetujuan klinis belum tersedia, bukan karena ketidaksesuaian instrumen.

## 6. Hasil Verifikasi Stage 6.2.2

### 6.1 Kuat
- Cutoff Hb <120 g/L untuk perempuan 12–14 nonpregnant dan 15–65 nonpregnant
  (S1, S2).
- Severity 110–119 / 80–109 / <80 g/L (S1, S2), dengan catatan bukan protokol
  kegawatan.
- Gejala umum tidak spesifik (S3) dan HMB dapat menyebabkan anemia (S3, S5).
- BMI-for-age 5–19 tahun dan cutoff z-score (S4).

### 6.2 Lemah/usulan developer
- Kategori `no_specific_findings`, `needs_attention`, `hb_test_recommended`,
  `urgent_evaluation`.
- Ambang “sering” untuk gejala dan “frekuensi rendah” untuk makanan.
- Klaster gejala dan kombinasi faktor risiko (tanpa bobot).
- Anjuran pemeriksaan Hb berdasarkan faktor risiko.
- Teks rekomendasi dan triage.

### 6.3 Belum dapat diverifikasi / blockers
- Status kehamilan tidak ditanyakan, padahal cutoff berbeda (trimester
  pertama/ketiga <110 g/L; kedua <105 g/L).
- Rentang usia tidak dibatasi 12–15; cutoff <120 tidak berlaku untuk <12.
- Konversi Hb sudah ditetapkan; rentang input universal tetap belum
  terverifikasi. Stage 6.3.3 memakai penjaga satuan ≥100 g/dL (provisional).
- Pada snapshot Stage 6.2.2, pedoman resmi Indonesia untuk TTD
  (isi/dosis/jadwal) dan penanganan anemia remaja belum ditemukan; S6/S7 hanya
  rilis program. Addendum §8 menemukan S9/S10/S16, tetapi isi teknis S8,
  keberlakuan lanjutan S9, dan dosis terapi individual masih belum lengkap.
- LILA tidak memiliki cutoff remaja WHO yang terverifikasi.
- Protokol rujukan/urgent dan red flags belum disetujui.

### 6.4 Konflik antar-sumber/desain
- S1 memakai <110 g/L untuk trimester pertama/ketiga dan <105 g/L untuk
  trimester kedua, sedangkan aturan saat ini mengasumsikan nonpregnant tanpa
  data.
- S1 memakai <115 g/L untuk usia 5–11, sedangkan aplikasi menerima usia <12.
- S5 mendefinisikan HMB dari gangguan kualitas hidup; Q15 hanya “lebih
  banyak/lebih lama”, sehingga tidak dapat disebut HMB.
- Kategori `hb_test_recommended` tidak masuk akal bila Hb sudah tersedia dan
  di bawah cutoff; perlu kategori evaluasi klinis atau definisi ulang.
- `HEMOSYS_SCREENING_RULES.md` mempertahankan `clinicalCategory: null`,
  sedangkan `SCREENING_RULES_SPECIFICATION.md` mengusulkan kategori. Kategori
  tetap usulan, bukan keputusan final.

## 7. Batas Inferensi
- Hubungan gejala/pola makan dengan anemia bersifat asosiatif; bukan sebab
  akibat dan bukan diagnosis.
- Angka cutoff/kategori yang tidak dapat diatribusikan ke sumber resmi ditandai
  `DEVELOPER_PROPOSED` atau `NEEDS_CLINICAL_REVIEW`.
- Dokumen ini tidak mengklaim validasi klinis.


---

## 8. Addendum Verifikasi Evidence (16 Desember 2026)

Addendum ini memperbarui snapshot Stage 6.2.2 di atas tanpa menghapusnya. Sumber tambahan ditelusuri ke halaman/dokumen asli, bukan hanya cuplikan mesin pencari. Status “terverifikasi” berarti isi/bagian yang disebut dapat diperiksa pada sumber; bukan berarti seluruh dokumen telah dinilai atau disetujui sebagai protokol HEMOSYS.

### 8.1 Sumber tambahan dan status verifikasi

| ID | Judul | Organisasi/penulis | Tahun | Jenis dan status | URL langsung | Bagian/tabel/halaman yang diperiksa | Klaim yang didukung dan batas |
|---|---|---|---|---|---|---|---|
| S9 | Keputusan Menteri Kesehatan RI Nomor HK.01.07/MENKES/2015/2023 tentang Petunjuk Teknis Integrasi Pelayanan Kesehatan Primer | Kementerian Kesehatan RI | 2023 (ditetapkan 29 Agustus 2023) | Keputusan Menteri dan juknis resmi; PDF JDIH dibuka | https://jdih.kemkes.go.id/common/dokumen/KMK%20No.%20HK.01.07-MENKES-2015-2023%20ttg%20Juknis%20Integrasi%20Pelayanan%20Kesehatan%20Primer-signed.pdf | Lampiran Bab Pelayanan Kesehatan Anak Usia Sekolah dan Remaja, halaman tercetak 65–67 (PDF sekitar 66–68): sasaran skrining, anamnesis, PoCT/hematology analyzer, alur Hb; halaman tercetak 85–86: TTD sekolah | Memuat skrining remaja putri usia 12 dan 15 yang belum pernah diskrining; UKS/M kelas 7 dan 10; pemeriksaan Hb; kategori Hb <12 g/dL dan severity 11–11,9 / 8–10,9 / <8 g/dL; rujukan anemia berat; program pencegahan TTD 1 tablet/minggu untuk siswi SMP/SMA kelas 7–12 dengan 60 mg besi elemental + 400 mcg asam folat. Regimen terapi anemia yang ditampilkan terpisah **bukan** rekomendasi dosis untuk aplikasi. Metadata status keberlakuan/riwayat pencabutan keputusan ini belum diverifikasi terpisah; periksa JDIH sebelum penggunaan operasional. |
| S10 | Peraturan Menteri Kesehatan Nomor 2 Tahun 2025 tentang Penyelenggaraan Upaya Kesehatan Reproduksi | Kementerian Kesehatan RI | 2025 (20 Februari 2025) | Peraturan Menteri; status JDIH: berlaku; PDF resmi dibuka | https://jdih.kemkes.go.id/storage/documents/pdfs/2025permenkes002.pdf | Pasal 4 (siklus hidup); Pasal 12–15, khususnya Pasal 12 (usia 7 sampai sebelum 18 tahun), Pasal 14 (skrining anemia dan suplementasi gizi), Pasal 15 ayat (3) (privasi/kerahasiaan konseling); Pasal 18 (tempat layanan) | Menegaskan pendekatan kesehatan reproduksi sesuai tahap perkembangan, skrining anemia dan suplementasi gizi pada remaja, serta privasi/kerahasiaan konseling. Tidak memuat dosis TTD remaja yang dapat dipakai sebagai resep aplikasi. |
| S11 | Undang-Undang Republik Indonesia Nomor 27 Tahun 2022 tentang Pelindungan Data Pribadi | Republik Indonesia | 2022 | Undang-undang; PDF resmi BPK dibuka | https://peraturan.bpk.go.id/Download/224884/UU_Nomor_27_Tahun_2022.pdf | Pasal 22–25, khususnya Pasal 25 ayat (1)–(2), halaman tercetak 13; Pasal 27–29 | Pemrosesan data pribadi anak diselenggarakan secara khusus dan wajib mendapat persetujuan orang tua dan/atau wali; Pasal 27–29 mengatur pemrosesan terbatas/spesifik, sesuai tujuan, serta akurasi/kelengkapan/konsistensi. Tidak menggantikan analisis hukum atas peran pengendali/prosesor, dasar pemrosesan, retensi, keamanan, dan kewajiban lain. |
| S12 | Best practices for haemoglobin measurement in population-level anaemia surveys: technical brief | WHO dan UNICEF | 2024 (WHO publication page mencantumkan 31 Desember 2023; brief bertanggal Januari 2024) | Technical brief resmi bersama; PDF IRIS dibuka | https://iris.who.int/bitstream/handle/10665/376128/9789240087651-eng.pdf | Bagian Background dan Current best practices, terutama halaman 1–5 | Single-drop kapiler dapat menghasilkan error acak/sistematis yang substansial pada survei; mendukung pencatatan teknik pengambilan dan kendali mutu. Fokusnya survei prevalensi populasi, bukan panduan diagnosis individual. Untuk pernyataan normatif pengukuran individual, gunakan juga S1 WHO 2024. |
| S13 | Global accelerated action for the health of adolescents (AA-HA!): guidance to support country implementation, 2nd edition — bagian layanan kesehatan remaja | WHO | 2023 (edisi kedua) | Panduan teknis resmi WHO | https://www.who.int/initiatives/global-accelerated-action-for-the-health-of-adolescent/aa-ha%21-guidance-2d-edition/chapter-5/section-5-3 | Chapter 5, Section 5.3 (protect privacy/confidentiality; age-appropriate consent and assent) | Mendukung pendekatan layanan ramah remaja, privasi/kerahasiaan dan proses consent/assent sesuai usia. Ini panduan praktik, bukan pengganti ketentuan persetujuan pemrosesan data menurut UU PDP Indonesia. |
| S14 | Screening and Management of Bleeding Disorders in Adolescents With Heavy Menstrual Bleeding: ACOG Committee Opinion No. 785 | American College of Obstetricians and Gynecologists | 2019 | Pendapat komite profesi / clinical guidance; abstrak PubMed diperiksa | https://pubmed.ncbi.nlm.nih.gov/31441825/ | Committee Opinion 785, abstrak; DOI 10.1097/AOG.0000000000003411 | Menyatakan evaluasi remaja dengan HMB perlu menilai anemia akibat kehilangan darah, ferritin, gangguan endokrin dan gangguan perdarahan; definisi HMB terkait dampak pada kualitas hidup. Sumber pendukung AS, bukan pedoman Indonesia dan bukan dasar mendiagnosis HMB dari Q15. |
| S15 | Heavy menstrual bleeding: assessment and management (NG88) | National Institute for Health and Care Excellence (NICE) | 2018; diperbarui 7 Juli 2026 | Pedoman klinis resmi; halaman rekomendasi diperiksa | https://www.nice.org.uk/guidance/ng88 | Overview dan Recommendations; pembaruan terakhir 7 Juli 2026 | HMB dinilai berdasarkan dampak pada kualitas hidup dan memerlukan asesmen; pedoman tidak khusus remaja Indonesia. Q15 tidak cukup untuk menetapkan HMB. |
| S16 | Keputusan Menteri Kesehatan RI Nomor HK.01.07/MENKES/84/2026 tentang Petunjuk Teknis Cek Kesehatan Gratis | Kementerian Kesehatan RI | 2026 (9 Februari 2026) | Keputusan Menteri dan juknis resmi; PDF JDIH dibuka untuk menilai ruang lingkup | https://jdih.kemkes.go.id/storage/documents/pdfs/2026kepmenkes084.pdf | Diktum KEEMPAT dan Lampiran Bab I: CKG usia sekolah/remaja 7–17; halaman tercetak 5–6 menyebut CKG Sekolah dan layanan ibu hamil/bayi mengikuti pedoman terpisah; tabel anemia pada lampiran dewasa | Ditelaah sebagai sumber terbaru untuk menghindari salah-terap: juknis CKG ini secara eksplisit menyatakan CKG Sekolah mengikuti pedoman terpisah. Tabel anemia dewasa/CKG tidak dipakai sebagai cutoff atau tata laksana remaja HEMOSYS. |

### 8.2 Koreksi status sumber lama dan batas ruang lingkup terbaru

- **S8 (Permenkes 88/2014):** JDIH Kemenkes menyediakan halaman resmi yang menyatakan Permenkes 88/2014 berstatus **Berlaku**, tanggal penetapan 11 November 2014 dan pengundangan 1 Desember 2014. URL metadata: https://jdih.kemkes.go.id/documents/peraturan-menteri-kesehatan-nomor-88-tahun-2014. Halaman menyediakan “Unduh/Baca”, tetapi isi lengkap dan pasal teknisnya tidak berhasil diekstrak/diperiksa dalam telaah ini. Karena itu, jangan mengklaim komposisi atau dosis hanya berdasarkan metadata tersebut. S9 memberi bukti terpisah mengenai program TTD remaja.
- **S16 (KMK 84/2026 tentang Juknis CKG):** dokumen terbaru ini menetapkan sasaran CKG umum usia sekolah/remaja 7–17 tahun, tetapi menyatakan pelaksanaan CKG Sekolah mengikuti pedoman terpisah. Tabel anemia yang diperiksa pada bagian CKG umum tidak boleh dipindahkan begitu saja menjadi protokol remaja HEMOSYS. S16 dicatat untuk mencegah penggunaan silang konteks, bukan sebagai sumber cutoff HEMOSYS.
- **S6/S7 (rilis berita Kemenkes 2022):** tetap merupakan rilis berita, bukan pedoman klinis. Jangan gunakan rilis tersebut sebagai sumber tunggal dosis/jadwal.
- **S9 (KMK 2015/2023):** dokumen resmi dan bagian yang relevan berhasil diperiksa. Namun, status pencabutan/perubahan setelah 2023 belum berhasil diverifikasi dari metadata register JDIH. S10 (Permenkes 2/2025) mengonfirmasi kerangka skrining anemia dan suplementasi remaja, tetapi tidak menggantikan kebutuhan pemeriksaan status terkini S9.
- **S1 (WHO 2024):** selain Tabel 2–3 cutoff/severity, bagian pengukuran Hb (Normative statement 3, halaman tercetak 20) merekomendasikan darah vena, automated haematology analyser dan quality control tinggi. WHO menyatakan variasi kapiler–vena jelas, besarnya belum dapat dipastikan, dan tidak tersedia faktor konversi universal.
- **S1 (WHO 2024), Table 4–5:** WHO merekomendasikan penyesuaian elevasi tempat tinggal dan merokok. Table 4 memberi penyesuaian elevasi 0 g/L pada 1–499 m, 4 pada 500–999 m, 8 pada 1000–1499 m, 11 pada 1500–1999 m, 14 pada 2000–2499 m, dan seterusnya. Table 5: 3 g/L untuk perokok dengan jumlah tidak diketahui atau <10 batang/hari, 5 untuk 10–19, 6 untuk >20; penyesuaian dikurangkan dari Hb terukur atau ditambahkan ke cutoff. Kuesioner HEMOSYS tidak mengumpulkan elevasi tempat tinggal/merokok; jangan membuat asumsi atau menambah pertanyaan tanpa persetujuan instrumen dan penilaian privasi.
- **S4 (WHO BMI-for-age):** cutoffs z-score 5–19 tahun adalah overweight >+1 SD, obesity >+2 SD, thinness <−2 SD, severe thinness <−3 SD. Perlu umur dan jenis kelamin; bukan indikator anemia.
- **S3 (WHO Anaemia fact sheet, 10 Februari 2025):** gejala umum yang disebut meliputi lelah, pusing/light-headed, tangan/kaki dingin, sakit kepala dan sesak saat aktivitas; gejala ini tidak spesifik. Sumber juga membahas penyebab beragam, makanan kaya besi, vitamin C, teh/kopi/kakao/kalsium dan perdarahan menstruasi berat. Q7 sulit konsentrasi tidak disebut sebagai gejala spesifik dalam daftar tersebut.
- **S5/S15 (NICE NG88):** status pembaruan yang diperiksa adalah 7 Juli 2026. NICE bukan pedoman khusus remaja Indonesia.
- **S14 (ACOG):** sumber profesi pendukung untuk remaja dengan HMB; tidak mengubah Q15 menjadi alat diagnosis.

### 8.3 Crosswalk klaim dan keputusan

| Kelompok klaim | Sumber utama | ID worksheet yang didukung |
|---|---|---|
| Cakupan usia dan program skrining remaja | S1, S9, S10, S16 (scope exclusion) | A-01, A-02, D-01 |
| Cutoff Hb, severity, penyesuaian eksternal | S1, S9 | A-03, B-01, B-02, B-03, B-07, C-06, D-03 |
| Kapiler/vena, PoCT, alat dan kendali mutu | S1, S9, S12 | B-04, B-05, B-06, B-07, C-05 |
| Gejala, diet dan interpretasi terbatas | S3, S9 | C-02, C-03, F-01, F-04, F-06 |
| Menstruasi/HMB dan konsultasi | S3, S10, S14, S15 | D-02, D-04, F-02, F-03 |
| Pencegahan TTD dan batas terapi | S9, S10 | E-01, E-02, E-03, E-04, E-05 |
| BMI-for-age dan batas LILA | S4 | F-05 |
| Privasi, kerahasiaan, consent/assent | S10, S11, S13 | A-04, D-05 |

### 8.4 Bukti yang belum berhasil diverifikasi / batas pencarian

1. Isi lengkap Permenkes 88/2014 pada dokumen yang dapat diekstrak, termasuk rincian pasal/standar produk: **belum diverifikasi**. JDIH mengonfirmasi metadata dan status “Berlaku”, tetapi ekstraksi isi tidak tersedia dalam sesi ini.
2. Apakah KMK HK.01.07/MENKES/2015/2023 telah diubah/dicabut setelah ditetapkan: **belum diverifikasi secara terpisah**. Bagian dokumen asli dapat dibaca, tetapi metadata riwayat regulasi perlu pemeriksaan JDIH lanjutan.
3. Pedoman nasional yang menetapkan rentang input universal untuk seluruh merek/metode Hb atau masa berlaku klinis universal hasil Hb: **tidak ditemukan** dalam sumber yang diperiksa.
4. Protokol nasional yang dapat langsung dijadikan algoritme red flags/kegawatdaruratan berdasarkan kombinasi pertanyaan SIRANI: **tidak diverifikasi**. Juknis rujukan anemia berat bukan algoritme gawat darurat HEMOSYS.
5. Cutoff LILA yang tervalidasi khusus untuk remaja putri 12–15 tahun dan tujuan skrining anemia: **tidak ditemukan**.
6. Bukti validasi kuesioner SIRANI 20 pertanyaan sebagai prediktor anemia individual, termasuk ambang frekuensi makanan/gejala: **tidak ditemukan** dalam sumber yang diperiksa.

### 8.5 Interpretasi akhir evidence

- Bukti WHO 2024 dan Juknis Kemenkes 2023 mendukung angka Hb/severity untuk kelompok yang sesuai, tetapi penggunaan dalam HEMOSYS tetap memerlukan persetujuan klinis.
- Juknis Kemenkes 2023 mendukung informasi program pencegahan TTD 1 tablet/minggu dengan kandungan 60 mg besi elemental dan 400 mcg asam folat untuk siswi SMP/SMA kelas 7–12. Ini adalah edukasi program, bukan dosis pengobatan anemia dan bukan instruksi terapi individual.
- Sumber Kemenkes 2023 memuat tata laksana anemia dengan dosis harian yang terpisah menurut tingkat keparahan. Detail dosis terapi tersebut **tidak boleh dipindahkan menjadi rekomendasi aplikasi**.
- Permenkes 2/2025 menguatkan pendekatan kesehatan reproduksi remaja sesuai usia, skrining anemia, suplementasi, dan kerahasiaan konseling.
- Tidak ada satu pun sumber yang mengesahkan rule engine, kategori status, skor gejala/makanan, atau protokol triage HEMOSYS. Semua itu tetap memerlukan keputusan klinis dan/atau validasi tersendiri.

### 8.6 Status evidence base dan Stage 6.3 (snapshot historis 6.2.5)

Evidence base kini lebih lengkap daripada snapshot Stage 6.2.2, khususnya untuk program TTD, pengukuran Hb dan perlindungan remaja. Pada snapshot 6.2.5, status keseluruhan tetap **PARTIAL** untuk evidence dan **BLOCKED** untuk Stage 6.3 karena:
- status keberlakuan lanjutan S9 belum dikonfirmasi terpisah;
- isi teknis penuh S8 belum berhasil diperiksa;
- tidak ada masa berlaku Hb universal/rentang input universal yang terverifikasi;
- tidak ada protokol emergensi HEMOSYS yang tervalidasi;
- kategori/status dan redaksi final belum disetujui;
- telaah AI 34 keputusan (22 `ACCEPT_WITH_LIMITS`, 10 `REVISE`, 1 `REJECT`,
  1 `DEFER`) bukan persetujuan klinis; seluruh status klinis
  `PENDING_CLINICAL_REVIEW`;
- belum ada persetujuan tertulis tenaga kesehatan untuk 34 keputusan.

---

## 9. Addendum Stage 6.3.1 — AI-Proposed Implementation Baseline

**Status:** tidak ada sumber evidence baru pada addendum ini. Stage 6.3.1
mengubah cara keputusan dioperasionalkan, bukan menambah klaim klinis.

Disposition AI final untuk 34 ID:

| Disposition AI | Jumlah | ID |
|---|---:|---|
| `AI_APPROVED_FOR_IMPLEMENTATION` | 2 | B-01, B-05 |
| `AI_APPROVED_WITH_LIMITATIONS` | 16 | A-01, A-03, B-02, B-03, C-01, D-02, D-03, D-05, E-02, E-04, E-05, F-01, F-02, F-03, F-04, F-06 |
| `AI_REVISED` | 11 | A-02, A-04, B-04, B-06, C-02, C-03, C-05, C-07, D-04, E-03, F-05 |
| `AI_REJECTED` | 2 | C-04, C-06 |
| `AI_DEFERRED` | 3 | B-07, D-01, E-01 |
| **Total** | **34** |  |

Baseline evidence yang tetap berlaku:

- WHO 2024 `<120 g/L` untuk perempuan nonpregnant 12–14/15; 120 g/L adalah
  at/above reference.
- Severity 110–119/80–109/<80 g/L adalah klasifikasi deskriptif, bukan triage.
- Kehamilan tidak dikumpulkan; `pregnancy_status=not_assessed` wajib.
- Tidak ada masa berlaku Hb universal, rentang input universal, konversi
  kapiler-vena, atau protokol red flags HEMOSYS yang terverifikasi.
- S9/S10 mendukung informasi program pencegahan TTD, tetapi bukan dosis terapi
  individual atau izin resep.
- S4 mendukung BMI-for-age secara konseptual; baseline Stage 6.3.1 hanya
  menyimpan antropometri mentah dan tidak mengklasifikasikan anemia/gizi.

Status evidence base tetap **PARTIAL** karena S8/S9 dan protokol lokal belum
lengkap. Status perencanaan Stage 6.3.1:
`PARTIALLY_READY_FOR_RULE_ENGINE_IMPLEMENTATION`, bukan persetujuan klinis.
Seluruh 34 status klinis tetap `PENDING_CLINICAL_REVIEW`; tidak ada
`CLINICIAN_APPROVED`.

Status Stage 6.3.3: hardening kontrak rule engine; penjaga satuan Hb ≥100 g/dL
dan pemisahan validasi teknis dari interpretasi klinis masih provisional dan
`PENDING_CLINICAL_REVIEW`.
