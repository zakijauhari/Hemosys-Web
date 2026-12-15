# HEMOSYS — Screening Rules Specification

**Versi:** 1.0-draft  
**Basis:** `kuesioner sirani 1.docx` (20 pertanyaan), `CLINICAL_EVIDENCE_BASE.md`,
`SCREENING_RELATIONSHIP_MATRIX.md`.  
**Status:** rancangan; belum disetujui tenaga kesehatan dan belum boleh
diimplementasikan sebelum kuesioner frontend diselaraskan.

## 1. Prinsip

- Tidak ada skor total, bobot, atau ambang numerik arbitrer.
- Rule engine hanya mengubah jawaban menjadi temuan deskriptif dan status
  skrining berbasis kondisi eksplisit.
- Bukti objektif (Hb valid) dipisahkan dari keluhan, faktor risiko, dan
  informasi pendukung.
- Gejala dan pola makan tidak pernah menjadi diagnosis.
- Setiap aturan memiliki ID, kondisi, temuan, alasan, sumber, keterbatasan, dan
  validasi.
- AI hanya menjelaskan; AI tidak menentukan status.

## 2. Status Skrining (Usulan Awal)

Empat kategori awal dievaluasi; diusulkan tambahan `no_specific_findings` agar
hasil tanpa risiko tidak dipaksa masuk “perlu perhatian”.

| Status | Arti | Dasar |
|---|---|---|
| `insufficient_data` | Data wajib tidak lengkap, Hb invalid, atau jawaban kontradiktif | Validasi instrumen |
| `no_specific_findings` | Data lengkap, tidak ada faktor risiko/keluhan yang teridentifikasi | Usulan pengembang |
| `needs_attention` | Ada keluhan/faktor risiko tanpa indikasi tes Hb mendesak | Usulan pengembang |
| `hb_test_recommended` | Ada faktor risiko bermakna dan Hb tidak tersedia/invalid/terlalu lama | Usulan pengembang + S1–S3 |
| `urgent_evaluation` | Hb berat atau tanda bahaya eksplisit | NEEDS_CLINICAL_REVIEW; protokol belum ada |

**Pemisahan status Hb:** `hb_assessment` berdiri sendiri:
`hb_not_available`, `hb_invalid`, `hb_at_or_above_cutoff`,
`hb_below_cutoff_mild`, `hb_below_cutoff_moderate`, `hb_below_cutoff_severe`.
Istilah “normal” tidak dipakai karena Hb normal tidak menyingkirkan defisiensi
besi (S3).

## 3. Aturan Hb (Evidence-Supported, Butuh Review)

Untuk remaja putri 12–15 tahun tidak hamil, ambang anemia yang dipakai adalah
**Hb < 120 g/L** (S1, S2). Tingkat keparahan menurut WHO 2011:
ringan 110–119, sedang 80–109, berat < 80 g/L (S2). Faktor penyesuaian
(ketinggian, merokok, kehamilan) dan pembaruan 2024 harus ditinjau tenaga
kesehatan sebelum teks pengguna difinalkan.

Validasi Hb:
- angka positif, satuan g/dL, rentang kewajaran;
- tanggal valid atau `null` (tanggal tidak diketahui → interpretasi terbatas);
- Hb lama/tanpa konteks diperlakukan historis, bukan hasil terkini;
- Hb tanpa Q18=`Ya` tidak dianggap terkonfirmasi.

## 4. Aturan Antropometri
- Gunakan BMI-for-age WHO menurut umur dan jenis kelamin (S4).
- Cutoff referensi: severe thinness < -3 SD; thinness < -2 SD;
  overweight > +1 SD; obesity > +2 SD (S4).
- IMT/LILA bukan bukti anemia dan bukan penentu status skrining anemia.

## 5. Tabel Aturan

| Rule ID | Kondisi | Temuan | Status | Alasan | Sumber | Keterbatasan | Validasi |
|---|---|---|---|---|---|---|---|
| R-INS-001 | Q1–Q18 ada yang kosong/invalid | `insufficient_data` | DEVELOPER_PROPOSED | Data wajib tidak lengkap | Logika instrumen | Bukan temuan klinis | Skema wajib |
| R-INS-002 | Q2=Belum tetapi Q3 berisi usia; atau Q16 bukan Ya tetapi Q17 rutin; atau Q18 Tidak/Tidak ingat tetapi Q19 terisi | Warning kontradiksi | DEVELOPER_PROPOSED | Konsistensi instrumen | Logika instrumen | Jangan menimpa jawaban asli | Warning list |
| R-INS-003 | Q2=Belum | Q14/Q15 tidak ditafsirkan sebagai tidak teratur/berat | EVIDENCE_SUPPORTED | Belum menstruasi | Logika instrumen | — | Kondisi eksplisit |
| R-INS-004 | Q18=Tidak/Tidak ingat | Hb tidak terkonfirmasi | EVIDENCE_SUPPORTED | Hb tanpa pemeriksaan bukan hasil | Logika instrumen | Jangan anggap normal | Q18/Q19 |
| R-INS-005 | Q19 kosong/invalid | `hb_not_available`/`hb_invalid` | EVIDENCE_SUPPORTED | Data Hb tidak dapat dipakai | Validasi data | Jangan mengarang nilai | Angka/satuan/tanggal |
| R-SYM-001 | Q4=Sering | `reported_frequent_fatigue` | EVIDENCE_SUPPORTED | Kelelahan dilaporkan | S3 | Tidak spesifik | Keluhan |
| R-SYM-002 | Q5=Sering | `reported_frequent_low_energy` | EVIDENCE_SUPPORTED | Kelemahan dilaporkan | S3 | Tidak spesifik | Keluhan |
| R-SYM-003 | Q6=Sering | `reported_frequent_dizziness_or_headache` | EVIDENCE_SUPPORTED | Pusing/sakit kepala dilaporkan | S3 | Tidak spesifik | Keluhan |
| R-SYM-004 | Q7=Sering | `reported_frequent_concentration_difficulty` | EVIDENCE_SUPPORTED | Kesulitan konsentrasi dilaporkan | S3 | Tidak spesifik | Keluhan |
| R-SYM-005 | ≥2 dari Q4–Q7=Sering | `reported_symptom_cluster` | DEVELOPER_PROPOSED | Beban keluhan subjektif | S3 | Tumpang tindih | Jangan hitung ganda |
| R-DIET-001 | Q8=1–2 kali/Jarang | `lower_reported_animal_protein_frequency` | EVIDENCE_SUPPORTED | Sumber besi heme | S3 | Frekuensi bukan asupan | Frekuensi |
| R-DIET-002 | Q9/Q10 frekuensi rendah | `reported_low_vegetable_or_fruit_frequency` | DEVELOPER_PROPOSED | Vitamin C & pola makan | S3 | Bukan status besi | Frekuensi |
| R-DIET-003 | Q11=Sering atau Q12=Ya | `reported_dietary_risk_pattern` | EVIDENCE_SUPPORTED | Asupan/restriksi | S3 | Tidak menetapkan gangguan makan | Jawaban |
| R-DIET-004 | Q13=Sering dan Q8 frekuensi rendah | `reported_iron_inhibitor_with_low_iron_food` | EVIDENCE_SUPPORTED | Teh/kopi menghambat absorpsi | S3 | Tidak mengukur dosis | Kombinasi |
| R-MEN-001 | Q14=Tidak | `reported_irregular_menstruation` | EVIDENCE_SUPPORTED | Keteraturan menstruasi | Logika; S3 | Bukan penyebab | Q14 |
| R-MEN-002 | Q15=Ya | `reported_heavier_or_longer_menstruation` | EVIDENCE_SUPPORTED | Perdarahan menstruasi terkait anemia | S3, S5 | Subjektif; bukan menoragia | Q15 |
| R-TTD-001 | Q16=Tidak | `reported_never_received_ttd` | EVIDENCE_SUPPORTED | Riwayat TTD | Logika | Bukan status besi | Q16 |
| R-TTD-002 | Q17=Kadang-kadang/Tidak pernah diminum | `reported_ttd_adherence_gap` | DEVELOPER_PROPOSED | Kepatuhan TTD | Program TTD (review) | Bukan dosis/anemia | Q17 |
| R-TTD-003 | Q16/Q17 tidak konsisten | `ttd_consistency_warning` | DEVELOPER_PROPOSED | Logika instrumen | Logika | Perlu klarifikasi | Warning |
| R-HB-001 | Q19 valid < 120 g/L (perempuan 12–15, tidak hamil) | `hb_below_cutoff` | EVIDENCE_SUPPORTED | Ambang anemia | S1, S2 | Faktor penyesuaian | Angka/satuan/usia |
| R-HB-002 | Hb 110–119 / 80–109 / <80 | Mild/moderate/severe | EVIDENCE_SUPPORTED | Tingkat keparahan | S2 | Perlu review 2024 | Rentang |
| R-HB-003 | Hb ≥ 120 g/L tetapi ada keluhan/faktor risiko | `needs_attention`; Hb normal tidak menyingkirkan defisiensi besi | EVIDENCE_SUPPORTED | Hb indikator, bukan penentu tunggal | S3 | Bukan jaminan | Kombinasi |
| R-HB-004 | Hb invalid/tanggal tidak diketahui | `hb_invalid`/interpretasi terbatas | EVIDENCE_SUPPORTED | Validasi data | Validasi | Jangan menebak | Input |
| R-ANT-001 | Usia + BB/TB tersedia | BMI-for-age (z-score) | EVIDENCE_SUPPORTED | Referensi remaja | S4 | Bukan bukti anemia | Usia/jenis kelamin |
| R-ANT-002 | Anthro tidak lengkap | Tidak ada kesimpulan gizi | EVIDENCE_SUPPORTED | Data tidak cukup | S4 | — | Kelengkapan |
| R-STAT-001 | Hb < 80 g/L | `urgent_evaluation` | NEEDS_CLINICAL_REVIEW | Anemia berat | S2 | Protokol rujukan belum ada | Hb valid |
| R-STAT-002 | Tidak ada Hb valid + ≥1 faktor risiko (R-SYM/R-MEN/R-DIET) | `hb_test_recommended` | DEVELOPER_PROPOSED | Skrining awal | S1–S3 | Ambang/batas waktu perlu review | Kombinasi |
| R-STAT-003 | Ada faktor risiko tanpa indikasi Hb mendesak | `needs_attention` | DEVELOPER_PROPOSED | Edukasi/observasi | S3 | Bukan diagnosis | Kombinasi |
| R-STAT-004 | Tidak ada faktor risiko, data lengkap | `no_specific_findings` | DEVELOPER_PROPOSED | Tidak ada temuan | Logika | Tetap bukan jaminan sehat | Kelengkapan |
| R-STAT-005 | Data tidak lengkap/kontradiktif | `insufficient_data` | DEVELOPER_PROPOSED | Keterbatasan data | Logika | — | Validasi |
| R-URG-001 | Tanda bahaya eksplisit (pingsan, nyeri dada, sesak berat, perdarahan sangat banyak) | `urgent_evaluation` | NOT_IMPLEMENTED | Keselamatan | S3 (gejala berat) | Kuesioner tidak menanyakan red flags | Belum ada field |

## 6. Penanganan Khusus
- **Jawaban kosong/tidak tahu** bukan jawaban negatif.
- **Q15 subjektif** tidak dilabeli menoragia.
- **Hb tanpa tanggal** tetap `hb_below_cutoff` bila nilainya valid, tetapi
  ditandai historis/tidak terkini.
- **Q20** opsional; ketiadaannya tidak menghambat status skrining.
- **Skor numerik tidak digunakan.** Jika kelak dipertimbangkan, perlu metodologi,
  validitas, kalibrasi, dan persetujuan terpisah.

## 7. Kesesuaian Implementasi
Rule engine **belum boleh diimplementasikan** karena:
1. Status, cutoff, wording, dan rekam tindak lanjut belum disetujui.
2. Belum ada rule engine/`screening_results` yang menulis hasil.
3. Sebagian aturan masih `DEVELOPER_PROPOSED`/`NEEDS_CLINICAL_REVIEW`.

Kuesioner frontend sudah diselaraskan dengan sumber pada Stage 6.2.1; status
kepatuhan instrumen bukan lagi alasan penundaan.

## 8. Status Setiap Aturan
- EVIDENCE_SUPPORTED: R-INS-003/004/005, R-SYM-001–004, R-DIET-001/003/004,
  R-MEN-001/002, R-TTD-001, R-HB-001–004, R-ANT-001/002.
- DEVELOPER_PROPOSED: R-INS-001/002, R-SYM-005, R-DIET-002, R-TTD-002/003,
  R-STAT-002/003/004/005.
- NEEDS_CLINICAL_REVIEW: R-STAT-001.
- NOT_IMPLEMENTED: R-URG-001.