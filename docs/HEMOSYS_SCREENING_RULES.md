# HEMOSYS — Screening Rules Specification

**Versi:** 1.0-draft — belum disetujui secara klinis  
**Instrumen:** Kuesioner SIRANI, 20 pertanyaan, sumber `kuesioner sirani 1.docx`.

## 1. Prinsip Wajib

- Kuesioner dipertahankan utuh: 20 pertanyaan, urutan, redaksi, dan opsi sesuai dokumen sumber.
- Sistem melakukan **skrining awal faktor/keluhan**, bukan diagnosis anemia.
- Tidak ada skor total, bobot, kategori risiko, atau ambang klasifikasi yang boleh dianggap final tanpa validasi tenaga medis.
- Jawaban tidak tahu/tidak ingat/belum menstruasi/kosong/tidak berlaku diperlakukan sebagai status tersendiri.
- Data Hb diproses terpisah dari temuan kuesioner.
- Berat badan, tinggi badan, dan LILA bukan bukti anemia.
- Setiap aturan harus memiliki test case dan alasan yang dapat diaudit.

## 2. Struktur Instrumen Sumber

### A. Data Responden
1. Usia kamu saat ini: isian tahun.
2. Apakah kamu sudah mengalami menstruasi? `Ya` / `Belum`.
3. Kapan pertama kali kamu mengalami menstruasi? `Belum menstruasi` / isian tahun.

### B. Keluhan yang Dirasakan
Petunjuk: dalam 1 bulan terakhir.
4. Merasa cepat lelah saat melakukan kegiatan sehari-hari. `Tidak pernah` / `Kadang-kadang` / `Sering`.
5. Merasa lemas atau kurang bertenaga. Pilihan sama dengan Q4.
6. Sering merasa pusing atau sakit kepala. Pilihan sama dengan Q4.
7. Sulit berkonsentrasi saat belajar atau beraktivitas. Pilihan sama dengan Q4.

### C. Kebiasaan Makan dan Minum
8. Frekuensi lauk sumber protein hewani (ikan, ayam, daging, telur): `Setiap hari` / `3–6 kali seminggu` / `1–2 kali seminggu` / `Jarang/tidak pernah`.
9. Frekuensi sayuran: opsi sama dengan Q8.
10. Frekuensi buah: opsi sama dengan Q8.
11. Sering melewatkan makan utama: `Tidak pernah` / `Kadang-kadang` / `Sering`.
12. Pernah membatasi makan secara berlebihan untuk menurunkan berat badan: `Ya` / `Tidak`.
13. Frekuensi minum teh/kopi berdekatan dengan waktu makan: `Tidak pernah` / `Kadang-kadang` / `Sering`.

### D. Menstruasi dan Tablet Tambah Darah
14. Menstruasi biasanya teratur: `Ya` / `Tidak` / `Tidak tahu` / `Belum menstruasi`.
15. Darah menstruasi biasanya terasa lebih banyak atau berlangsung lebih lama dibanding biasanya: opsi sama dengan Q14.
16. Pernah menerima TTD dari sekolah/fasilitas kesehatan: `Ya` / `Tidak` / `Tidak ingat`.
17. Jika pernah menerima TTD, seberapa sering diminum sesuai anjuran: `Selalu/rutin` / `Kadang-kadang` / `Tidak pernah diminum` / `Belum pernah menerima TTD`.

### E. Pemeriksaan Kesehatan
18. Pernah menjalani pemeriksaan Hb: `Ya` / `Tidak` / `Tidak ingat`.
19. Jika pernah, hasil Hb dan tanggal pemeriksaan: Hb dalam g/dL dan tanggal bila diketahui.
20. Data pengukuran petugas bila tersedia: berat badan kg, tinggi badan cm, LILA cm.

## 3. Data Dictionary dan Mapping Awal

Kode internal berikut adalah representasi teknis opsi sumber, bukan perubahan redaksi UI.

| Q | Field | Kode jawaban |
|---|---|---|
| 1 | `age_years` | angka tahun |
| 2 | `has_menstruated` | `yes`, `not_yet` |
| 3 | `menarche_age_years` | `not_yet`, angka tahun |
| 4 | `fatigue_frequency` | `never`, `sometimes`, `often` |
| 5 | `low_energy_frequency` | `never`, `sometimes`, `often` |
| 6 | `dizziness_headache_frequency` | `never`, `sometimes`, `often` |
| 7 | `concentration_difficulty_frequency` | `never`, `sometimes`, `often` |
| 8 | `animal_protein_frequency` | `daily`, `3_6_weekly`, `1_2_weekly`, `rarely_never` |
| 9 | `vegetable_frequency` | sama |
| 10 | `fruit_frequency` | sama |
| 11 | `skips_main_meals_frequency` | `never`, `sometimes`, `often` |
| 12 | `excessive_diet_restriction` | `yes`, `no` |
| 13 | `tea_coffee_near_meals_frequency` | `never`, `sometimes`, `often` |
| 14 | `menstrual_regularity` | `yes`, `no`, `unknown`, `not_yet` |
| 15 | `heavier_or_longer_menstruation` | `yes`, `no`, `unknown`, `not_yet` |
| 16 | `ever_received_ttd` | `yes`, `no`, `unknown` |
| 17 | `ttd_adherence_report` | `routine`, `sometimes`, `never_taken`, `never_received` |
| 18 | `ever_hb_test` | `yes`, `no`, `unknown` |
| 19 | `hb_value_g_dl`, `hb_test_date` | numeric/date/unknown |
| 20 | `weight_kg`, `height_cm`, `muac_cm` | numeric optional |

## 4. Rule Specification — Versi Awal Non-Scoring

Aturan di bawah hanya mengidentifikasi jawaban yang perlu ditampilkan sebagai temuan deskriptif. Aturan ini **belum menetapkan tingkat risiko klinis** dan harus ditinjau tenaga medis.

### 4.1 Validasi dan kelengkapan
- Q1: validasi angka usia berdasarkan rentang yang disetujui pengelola/tenaga medis; jangan mengarang batas klinis.
- Q3: bila Q2=`not_yet`, Q3 harus `not_yet`; bila Q2=`yes`, Q3 dapat berisi usia menarche.
- Q14 dan Q15: bila Q2=`not_yet`, nilai yang sesuai adalah `not_yet`; jangan menilai menstruasi tidak teratur/berdarah banyak.
- Q16=`no` atau `unknown` tidak boleh dipaksa menjadi Q17=`never_taken`. Q17 memiliki opsi `never_received` yang harus dipertahankan.
- Q18=`no` atau `unknown`: Q19 tidak dapat ditafsirkan sebagai hasil pemeriksaan terkonfirmasi.
- Q19 kosong bukan berarti Hb normal.
- Q20 seluruhnya opsional sesuai ketersediaan pengukuran petugas.
- Tolak angka non-finite, negatif, format tanggal invalid, dan satuan yang tidak sesuai.

### 4.2 Keluhan
- Q4=`often` → flag deskriptif `reported_frequent_fatigue`.
- Q5=`often` → `reported_frequent_low_energy`.
- Q6=`often` → `reported_frequent_dizziness_or_headache`.
- Q7=`often` → `reported_frequent_concentration_difficulty`.
- `sometimes` dapat dicatat sebagai jawaban tetapi tidak otomatis dinaikkan menjadi flag prioritas.
- Keluhan bersifat tidak spesifik dan tidak membuktikan anemia.

### 4.3 Pola makan/minum
- Q8=`1_2_weekly` atau `rarely_never` → `lower_reported_animal_protein_frequency`.
- Q9/Q10 dapat ditampilkan sebagai frekuensi konsumsi sayur/buah, tetapi tidak boleh disamakan dengan defisiensi zat besi.
- Q11=`often` → `reported_frequent_skipping_main_meals`.
- Q12=`yes` → `reported_excessive_diet_restriction`.
- Q13=`often` → `reported_frequent_tea_coffee_near_meals`.
- Q8–Q13 adalah pola kebiasaan yang dilaporkan; jangan menyimpulkan asupan zat besi aktual tanpa data komposisi/porsi.

### 4.4 Menstruasi dan TTD
- Q14=`no` → `reported_irregular_menstruation`.
- Q14=`unknown` → simpan sebagai tidak diketahui, bukan flag negatif/positif.
- Q15=`yes` → `reported_heavier_or_longer_menstruation`; jangan memberi label klinis perdarahan menstruasi berat tanpa instrumen/ambang tervalidasi.
- Q15=`unknown` → tidak diketahui.
- Q16=`no` → `reported_never_received_ttd`.
- Q16=`unknown` → tidak diketahui.
- Q17=`sometimes` → `reported_inconsistent_ttd_adherence`.
- Q17=`never_taken` → `reported_ttd_not_taken`.
- Q17=`never_received` → `reported_ttd_never_received`.
- Periksa konsistensi Q16/Q17, tetapi jangan mengubah jawaban asli. Jika Q16=`yes` dan Q17=`never_received`, minta konfirmasi atau tandai inkonsistensi; jangan diam-diam menimpa.
- Q16=`no` dan Q17=`routine`/`sometimes`/`never_taken` juga inkonsisten dan perlu klarifikasi.

### 4.5 Hb
- Q18=`yes` dan Q19 memiliki nilai valid serta tanggal opsional → tandai `hb_result_reported`; nilai Hb diproses oleh modul terpisah.
- Q18=`no` → `hb_test_not_reported`.
- Q18=`unknown` atau Q19 kosong → `hb_status_unknown`.
- Jangan menampilkan “normal” ketika hasil tidak tersedia.
- Ambang interpretasi Hb harus ditentukan berdasarkan pedoman resmi terkini dan faktor relevan, kemudian disetujui tenaga medis. Jangan hard-code cutoff berdasarkan asumsi usia saja.
- Nilai Hb yang rendah terhadap referensi yang telah disetujui harus dijelaskan sebagai hasil di bawah ambang rujukan dan diarahkan untuk evaluasi tenaga kesehatan, bukan diagnosis oleh HEMOSYS.

### 4.6 Antropometri
- Q20 hanya disimpan sebagai data pengukuran petugas.
- Jangan menggunakan berat, tinggi, atau LILA untuk menyatakan anemia.
- Perhitungan status pertumbuhan, bila kelak diperlukan, adalah modul terpisah dan memerlukan referensi antropometri usia/jenis kelamin yang sesuai serta validasi profesional.

## 5. Bentuk Output Mesin Aturan

Contoh kontrak konseptual:

```json
{
  "questionnaire": "SIRANI",
  "questionnaireVersion": "1.0",
  "rulesetVersion": "0.1-draft",
  "screeningNature": "initial_risk_factor_screening_not_diagnosis",
  "findings": [
    {
      "code": "reported_frequent_fatigue",
      "sourceQuestion": 4,
      "answerCode": "often",
      "description": "Responden melaporkan sering merasa cepat lelah."
    }
  ],
  "unknowns": ["hb_result"],
  "consistencyWarnings": [],
  "hbAssessment": {
    "status": "not_assessed"
  },
  "clinicalCategory": null
}
```

`clinicalCategory` tetap `null` sampai skema kategori disetujui secara klinis. Output tidak boleh menyatakan diagnosis.

## 6. Rekomendasi dan Tindak Lanjut

Rekomendasi harus berupa katalog teks yang telah ditinjau tenaga medis/pengelola program. Rule engine menghubungkan flag dengan materi edukasi yang relevan; ia tidak boleh memberi resep, dosis, atau instruksi pengobatan personal. Jika ada keluhan berat atau kondisi yang membutuhkan pertolongan, tampilkan arahan layanan kesehatan yang telah disetujui tenaga medis.

## 7. AI Explanation Contract

LLM menerima:
- kelompok usia bila diperlukan dan aman,
- daftar finding code dan deskripsi yang sudah dihasilkan,
- status Hb (bukan data identitas),
- materi edukasi approved yang relevan,
- batasan gaya bahasa.

LLM dilarang:
- mengubah atau menambah temuan;
- menentukan kategori klinis;
- menyatakan diagnosis;
- mengarang hasil Hb;
- menyarankan obat/dosis;
- mengasumsikan jawaban kosong sebagai negatif;
- membuat klaim medis di luar sumber approved.

Output harus JSON sesuai schema, divalidasi server, dan bila invalid dibuang. Rule engine adalah sumber kebenaran.

## 8. Pengujian Minimum

1. Semua keluhan Q4–Q7=`never` → tidak ada flag keluhan sering.
2. Q4=`often` → hanya flag kelelahan sesuai Q4.
3. Q8=`rarely_never` → flag frekuensi lauk hewani rendah.
4. Q9/Q10 rendah → hanya deskripsi frekuensi sayur/buah, bukan diagnosis defisiensi besi.
5. Q2=`not_yet` → Q14/Q15 tidak ditafsirkan sebagai menstruasi tidak teratur/berat.
6. Q16=`unknown` → tidak dianggap tidak pernah menerima TTD.
7. Q16/Q17 inkonsisten → warning, jawaban asli tidak ditimpa.
8. Q18=`no` atau Q19 kosong → Hb tidak diketahui/tidak diperiksa, bukan normal.
9. Hb invalid/negatif/non-numeric → validasi gagal.
10. Q20 kosong → submit tetap dapat dilakukan.
11. TokenHarbor gagal → hasil rule engine tetap tersedia.
12. AI mencoba mengubah finding → output ditolak.
13. Jawaban tidak lengkap pada pertanyaan wajib → validasi sesuai kebijakan yang disetujui.
14. Semua opsi UI cocok persis dengan instrumen sumber.

## 9. Persetujuan Klinis yang Masih Dibutuhkan

- Persetujuan pemetaan jawaban ke flag.
- Definisi kategori hasil, bila kategori akan digunakan.
- Ambang Hb, faktor penyesuaian, dan wording interpretasi.
- Protokol eskalasi/tindak lanjut.
- Konten TTD dan jadwal program.
- Pemeriksaan validitas rentang usia, menarche, Hb, tanggal, dan antropometri.
- Uji coba keterpahaman pada sasaran usia dengan persetujuan yang sesuai.
