# HEMOSYS — Screening Rules Specification

**Versi:** 1.3-draft (Stage 6.3.3 — safety and contract hardening) — belum
disetujui secara klinis  
**Instrumen:** Kuesioner SIRANI, 20 pertanyaan, sumber `kuesioner sirani 1.docx`.

> Catatan Stage 6.2.2: kategori pada `SCREENING_RULES_SPECIFICATION.md` adalah
> usulan, bukan keputusan final. Field legacy `clinicalCategory` dipertahankan
> `null`; Stage 6.3.1 tidak memakai kategori tunggal.
>
> Catatan Stage 6.3.1: model keluaran worksheet §14 dipakai sebagai status
> struktural non-diagnostik (`scope_status`, `data_status`,
> `screening_summary`, `hb_assessment`, `pregnancy_status`, `findings`,
> `consistency_warnings`, `follow_up`). Dokumen ini tetap non-scoring: tidak
> memakai `needs_attention`, `hb_test_recommended`, `urgent_evaluation`,
> `test_hb`, `urgent`, atau kategori klinis. Seluruh 34 status klinis
> `PENDING_CLINICAL_REVIEW`.
>
> Catatan Stage 6.3.3: `out_of_scope` memakai
> `not_assessed`/`not_applicable`; validasi Hb teknis dipisahkan dari
> interpretasi klinis tanpa batas atas universal; nilai tiga digit g/dL seperti
> `120 g/dL` dikarantina sebagai kemungkinan salah satuan; follow-up Hb valid
> tidak dihapus oleh `data_status=insufficient`.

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
- Q1: cakupan produk 12–15 tahun inklusif; di luar itu `scope_status=out_of_scope` dan tidak ada interpretasi cutoff (A-01/A-02).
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
- Q9 atau Q10 `1–2 kali`/`Jarang` → `lower_reported_vegetable_or_fruit_frequency`; frekuensi tidak boleh disamakan dengan defisiensi zat besi.
- Q11=`often` atau Q12=`yes` → `reported_dietary_risk_pattern`.
- Q13=`often` → `reported_frequent_tea_coffee_near_meals`.
- Q8–Q13 adalah pola kebiasaan yang dilaporkan; jangan menyimpulkan asupan zat besi aktual tanpa data komposisi/porsi.

### 4.4 Menstruasi dan TTD
- Q2=`not_yet`: Q14/Q15 tidak ditafsirkan; simpan `not_yet` sebagai konteks.
- Q14=`no` → `reported_irregular_menstruation`.
- Q14=`unknown` → simpan sebagai tidak diketahui, bukan flag negatif/positif.
- Q15=`yes` → `reported_heavier_or_longer_menstruation`; jangan memberi label klinis perdarahan menstruasi berat tanpa instrumen/ambang tervalidasi.
- Q15=`unknown` → tidak diketahui.
- Q16=`no` → `reported_never_received_ttd`.
- Q16=`unknown` → tidak diketahui.
- Q17=`sometimes`/`never_taken` → `reported_ttd_adherence_gap`.
- Q17=`never_received` → simpan sebagai konteks; tidak membuat finding baru
  `reported_ttd_never_received`.
- Periksa konsistensi Q16/Q17, tetapi jangan mengubah jawaban asli. Jika Q16=`yes` dan Q17=`never_received`, minta konfirmasi atau tandai inkonsistensi; jangan diam-diam menimpa.
- Q16=`no` dan Q17=`routine`/`sometimes`/`never_taken` juga inkonsisten dan perlu klarifikasi.

### 4.5 Hb
- Q18=`yes` dan Q19 valid → hitung `hb_assessment` (`at_or_above_reference` atau `below_reference_*`); tanggal opsional hanya konteks historis.
- Q18=`no` atau Q19 kosong → `hb_assessment=not_available`.
- Q18=`unknown`/`no` dengan Q19 terisi → `hb_assessment=unverified` + warning kontradiksi.
- Q19 ada tetapi non-numerik, non-finite, non-positif, atau dicurigai salah satuan → `hb_assessment=invalid`.
- Tidak ada batas atas Hb klinis universal. Nilai tiga digit g/dL (≥100, termasuk `120 g/dL`) dianggap kemungkinan input g/L dan dikarantina; nilai mentah tidak diubah.
- Jangan menampilkan “normal” ketika hasil tidak tersedia/tidak valid/tidak terkonfirmasi.
- Ambang interpretasi Hb mengikuti pedoman resmi yang tercatat di `CLINICAL_EVIDENCE_BASE.md`; jangan menambah cutoff dari asumsi usia/kehamilan.
- Nilai Hb yang rendah terhadap referensi yang telah disetujui harus dijelaskan sebagai hasil di bawah ambang rujukan dan diarahkan untuk evaluasi tenaga kesehatan, bukan diagnosis oleh HEMOSYS.
- Cutoff WHO 2024 `<120 g/L` hanya untuk perempuan nonpregnant usia 12–14/15;
  kehamilan selalu `not_assessed` dan tidak boleh diasumsikan.
- Hb `not_available`, `invalid`, atau `unverified` tidak pernah ditampilkan
  sebagai normal; jangan membuat anjuran tes ulang otomatis.
- Tidak ada klasifikasi `urgent`/`emergency`; Hb severe `<80 g/L` tetap temuan
  deskriptif dengan anjuran asesmen klinis, bukan kegawatdaruratan otomatis.
- `data_status=insufficient` tidak menghapus Hb valid atau follow-up Hb. Data
  kuesioner dan Hb adalah dimensi terpisah.
- Kode warning kanonis: `menstruation_consistency_warning`,
  `ttd_consistency_warning`, `hb_consistency_warning`; warning tidak mengubah
  jawaban asli dan bukan diagnosis.

### 4.6 Antropometri
- Q20 hanya disimpan sebagai data pengukuran petugas.
- Jangan menggunakan berat, tinggi, atau LILA untuk menyatakan anemia.
- Perhitungan status pertumbuhan, bila kelak diperlukan, adalah modul terpisah dan memerlukan referensi antropometri usia/jenis kelamin yang sesuai serta validasi profesional.

## 5. Bentuk Output Mesin Aturan

Contoh kontrak konseptual:

```json
{
  "questionnaire": "SIRANI",
  "questionnaireVersion": "1.1",
  "rulesetVersion": "0.2-draft",
  "screeningNature": "initial_risk_factor_screening_not_diagnosis",
  "scope_status": "in_scope",
  "data_status": "ready",
  "screening_summary": "findings_reported",
  "hb_assessment": "not_available",
  "pregnancy_status": "not_assessed",
  "findings": [
    {
      "code": "reported_frequent_fatigue",
      "sourceQuestion": 4,
      "answerCode": "often",
      "description": "Responden melaporkan sering merasa cepat lelah."
    }
  ],
  "consistency_warnings": [],
  "follow_up": "discuss_with_health_worker",
  "clinicalCategory": null
}
```

Field legacy `clinicalCategory` dipertahankan `null` untuk kompatibilitas; ia
bukan bagian model keputusan Stage 6.3.1. Output tidak boleh menyatakan
diagnosis. `out_of_scope` memakai `data_status=not_assessed`,
`screening_summary=not_applicable`, `hb_assessment=not_assessed`, dan
`follow_up=not_applicable`; tidak menghasilkan temuan klinis.
`data_status=insufficient` tidak menghasilkan kesimpulan kesehatan, tetapi tidak
menghapus `hb_assessment` valid atau follow-up Hb yang dipicu. Field legacy
`needs_attention`, `hb_test_recommended`, `urgent_evaluation`, `test_hb`, dan
`urgent` tidak dipakai.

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
8. Q18=`no` atau Q19 kosong → `hb_assessment=not_available`, bukan normal.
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
- Persetujuan manusia tertulis; rekomendasi telaah AI dan status
  `ACCEPT_WITH_LIMITS`/`REVISE`/`REJECT`/`DEFER` tidak menggantikannya.
