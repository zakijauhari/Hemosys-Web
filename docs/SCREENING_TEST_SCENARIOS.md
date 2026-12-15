# HEMOSYS — Screening Test Scenarios

**Versi:** 1.0-draft  
**Catatan:** 22 skenario sintetis. Bukan data pasien dan bukan validasi
klinis. Status yang belum disetujui ditandai `NEEDS_CLINICAL_REVIEW`.

Kode jawaban mengikuti dokumen sumber (mis. `Sering`, `Tidak pernah`,
`Jarang/tidak pernah`, `Ya`, `Belum`, `Tidak tahu`, `Belum menstruasi`).
Aturan merujuk `SCREENING_RULES_SPECIFICATION.md`.

## Ringkasan

| # | Fokus | Expected status | Rule utama |
|---|---|---|---|
| 1 | Tanpa keluhan/faktor risiko | `no_specific_findings` | R-STAT-004 |
| 2 | Satu keluhan lelah | `needs_attention` | R-SYM-001, R-STAT-003 |
| 3 | Beberapa keluhan bersamaan | `needs_attention` | R-SYM-005, R-STAT-003 |
| 4 | Keluhan + perdarahan lebih berat | `hb_test_recommended` | REL-01, R-MEN-002, R-STAT-002 |
| 5 | Pola makan kurang protein hewani | `hb_test_recommended` | R-DIET-001, R-STAT-002 |
| 6 | Pembatasan makan berlebihan | `needs_attention` | R-DIET-003, R-STAT-003 |
| 7 | TTD rutin | `no_specific_findings`/`needs_attention` | R-TTD-001/002 |
| 8 | TTD tidak pernah diminum | `needs_attention` | R-TTD-002 |
| 9 | Hb valid ≥120 tetapi ada keluhan | `needs_attention`; Hb at/above cutoff | R-HB-003 |
| 10 | Hb valid <120 | `hb_test_recommended` + hb below cutoff | R-HB-001 |
| 11 | Hb berat <80 | `urgent_evaluation` | R-STAT-001 (review) |
| 12 | Hb tidak tersedia | `hb_test_recommended` bila ada risiko | R-STAT-002 |
| 13 | Hb tidak valid | `insufficient_data`/Hb invalid | R-INS-005, R-HB-004 |
| 14 | Hb tanggal lama | Interpretasi terbatas | R-HB-004 |
| 15 | Belum menstruasi, Q14/Q15 relevan | Tidak menilai menstruasi | R-INS-003 |
| 16 | Kontradiksi Q16/Q17 | Warning + `insufficient_data` | R-INS-002, R-TTD-003 |
| 17 | Kontradiksi Q2/Q3 | Warning | R-INS-002 |
| 18 | Q18 tidak tetapi Q19 terisi | Hb tidak terkonfirmasi | R-INS-004 |
| 19 | Anthro tidak lengkap | Tidak ada kesimpulan gizi | R-ANT-002 |
| 20 | Anthro < -2 SD + pola makan kurang | Konteks gizi, bukan anemia | R-ANT-001, R-DIET-001 |
| 21 | Kombinasi keluhan + TTD gap + Hb tidak ada | `hb_test_recommended` | R-STAT-002 |
| 22 | Data wajib kosong | `insufficient_data` | R-INS-001 |

## Detail Skenario

### Skenario 1 — Tanpa keluhan/faktor risiko
- Q1=13; Q2=Ya; Q3=12; Q4–Q7=Tidak pernah; Q8–Q10=Setiap hari; Q11=Tidak pernah;
  Q12=Tidak; Q13=Tidak pernah; Q14=Ya; Q15=Tidak; Q16=Ya; Q17=Selalu/rutin;
  Q18=Tidak; Q19=—; Q20=—.
- Temuan: tidak ada keluhan/faktor risiko.
- Status: `no_specific_findings` (DEVELOPER_PROPOSED).
- Penjelasan: tidak ada temuan yang perlu diperhatikan dari kuesioner.
- Rekomendasi: REC-GEN-001.
- Tidak boleh: menyatakan pasti tidak anemia.

### Skenario 2 — Satu keluhan
- Q4=Sering; lainnya tanpa risiko; Q18=Tidak.
- Temuan: `reported_frequent_fatigue`.
- Status: `needs_attention`.
- Rekomendasi: REC-CARE-001.
- Batas: keluhan tidak spesifik.

### Skenario 3 — Beberapa keluhan
- Q4=Sering; Q5=Sering; Q6=Kadang-kadang; Q7=Sering; lainnya tanpa risiko.
- Temuan: klaster keluhan (`reported_symptom_cluster`).
- Status: `needs_attention`; jangan hitung ganda.
- Rekomendasi: REC-CARE-001.

### Skenario 4 — Keluhan + perdarahan lebih berat
- Q4=Sering; Q15=Ya; Q14=Tidak; Q18=Tidak.
- Temuan: keluhan + `reported_heavier_or_longer_menstruation`.
- Status: `hb_test_recommended`.
- Rekomendasi: REC-HB-001, REC-CARE-002.
- Batas: Q15 subjektif, bukan menoragia.

### Skenario 5 — Pola makan kurang
- Q8=1–2 kali seminggu; Q9=Jarang/tidak pernah; Q10=1–2 kali seminggu;
  Q13=Sering; lainnya tanpa keluhan.
- Temuan: protein hewani rendah + kombinasi penghambat absorpsi.
- Status: `hb_test_recommended`.
- Rekomendasi: REC-DIET-001, REC-DIET-002, REC-HB-001.

### Skenario 6 — Pembatasan makan
- Q12=Ya; Q11=Sering; Q8=Jarang/tidak pernah; Q4=Kadang-kadang.
- Temuan: pola makan berisiko.
- Status: `needs_attention`.
- Rekomendasi: REC-DIET-003, REC-CARE-001.
- Batas: tidak menetapkan gangguan makan.

### Skenario 7 — TTD rutin
- Q16=Ya; Q17=Selalu/rutin; tidak ada keluhan/faktor risiko.
- Temuan: kepatuhan TTD baik.
- Status: `no_specific_findings`/`needs_attention` (tergantung faktor lain).
- Rekomendasi: REC-GEN-001.
- Batas: TTD tidak menyingkirkan anemia.

### Skenario 8 — TTD tidak diminum
- Q16=Ya; Q17=Tidak pernah diminum.
- Temuan: `reported_ttd_adherence_gap`.
- Status: `needs_attention`.
- Rekomendasi: REC-TTD-001.

### Skenario 9 — Hb ≥120 + keluhan
- Q19=125 g/dL; Q4=Sering; Q18=Ya.
- Temuan: Hb at/above cutoff + keluhan.
- Status: `needs_attention`; `hb_at_or_above_cutoff`.
- Rekomendasi: REC-CARE-001.
- Batas: Hb normal tidak menyingkirkan defisiensi besi (S3).

### Skenario 10 — Hb <120
- Q19=115 g/dL; Q18=Ya; tanpa keluhan/faktor risiko.
- Temuan: `hb_below_cutoff` (mild).
- Status: `hb_test_recommended` (hasil sudah ada; tindak lanjut sesuai aturan).
- Rekomendasi: REC-CARE-001/REC-URG-001 tergantung severity (review).

### Skenario 11 — Hb berat
- Q19=75 g/dL; Q18=Ya.
- Temuan: `hb_below_cutoff_severe`.
- Status: `urgent_evaluation` (NEEDS_CLINICAL_REVIEW).
- Rekomendasi: REC-URG-001.
- Batas: protokol rujukan belum ditetapkan.

### Skenario 12 — Hb tidak tersedia
- Q18=Tidak; Q19=—; Q4=Sering; Q15=Ya.
- Status: `hb_test_recommended`.
- Rekomendasi: REC-HB-001.

### Skenario 13 — Hb tidak valid
- Q18=Ya; Q19=`-5` atau `abc`.
- Temuan: `hb_invalid`.
- Status: `insufficient_data`/`hb_test_recommended` bila risiko.
- Rekomendasi: REC-HB-002.
- Batas: jangan menebak Hb.

### Skenario 14 — Hb tanggal lama
- Q19=118 g/dL dengan tanggal >12 bulan lalu.
- Temuan: hasil historis, interpretasi terbatas.
- Status: `needs_attention`/`hb_test_recommended`.
- Rekomendasi: REC-HB-002.
- Batas: batas “lama” perlu persetujuan klinis.

### Skenario 15 — Belum menstruasi
- Q2=Belum; Q3=Belum menstruasi; Q14=Belum menstruasi; Q15=Belum menstruasi;
  Q4–Q7=Tidak pernah.
- Temuan: tidak menilai menstruasi.
- Status: `no_specific_findings`.
- Batas: jangan menilai keteraturan/perdarahan.

### Skenario 16 — Kontradiksi TTD
- Q16=Tidak; Q17=Selalu/rutin.
- Temuan: warning konsistensi.
- Status: `insufficient_data` atau `needs_attention` + klarifikasi.
- Rekomendasi: REC-TTD-002.

### Skenario 17 — Kontradiksi menstruasi
- Q2=Belum; Q3=12 tahun.
- Temuan: warning konsistensi.
- Status: `insufficient_data`.
- Tidak menimpa jawaban asli.

### Skenario 18 — Q18 tidak tetapi Q19 terisi
- Q18=Tidak; Q19=110 g/dL.
- Temuan: Hb tidak terkonfirmasi.
- Status: `insufficient_data`/Hb unknown.
- Rekomendasi: REC-HB-002.

### Skenario 19 — Anthro tidak lengkap
- Q20 hanya BB; Q1=13.
- Status: tidak ada kesimpulan gizi; status skrining mengikuti data lain.
- Rule: R-ANT-002.

### Skenario 20 — Anthro <-2 SD
- Q1=13; BB/TB menghasilkan BMI-for-age < -2 SD; Q8=Jarang/tidak pernah.
- Temuan: thinness (referensi WHO) + pola makan kurang.
- Status: `needs_attention`; bukan anemia.
- Rekomendasi: REC-DIET-003/REC-CARE-001.
- Batas: IMT bukan bukti anemia.

### Skenario 21 — Kombinasi
- Q4=Sering; Q7=Sering; Q15=Ya; Q16=Ya; Q17=Kadang-kadang; Q18=Tidak.
- Status: `hb_test_recommended`.
- Rekomendasi: REC-HB-001, REC-TTD-001, REC-CARE-001.

### Skenario 22 — Data wajib kosong
- Q1–Q18 banyak kosong; Q19 kosong.
- Status: `insufficient_data`.
- Rekomendasi: REC-GEN-002.

## Catatan Verifikasi
- Semua status `DEVELOPER_PROPOSED`/`NEEDS_CLINICAL_REVIEW` belum boleh
  dianggap hasil final.
- Skenario hanya menguji logika; bukan bukti validitas klinis.