# HEMOSYS — Screening Test Scenarios

**Versi:** 1.3-draft (Stage 6.3.3 — safety and contract hardening)  
**Catatan:** 32 skenario sintetis. Bukan data pasien dan bukan validasi klinis.
Skenario menguji model keluaran worksheet §14 dan aturan
`SCREENING_RULES_SPECIFICATION.md`. Semua status klinis tetap
`PENDING_CLINICAL_REVIEW`.

**Stage 6.3.3:** skenario 28/29 memakai keluaran administratif
`not_assessed`/`not_applicable`; skenario 32 adalah karantina kesalahan satuan.
Kasus tambahan untuk Hb valid dengan kuesioner tidak lengkap ada di bagian
akhir dokumen; 32 skenario awal tetap dipertahankan sebagai riwayat baseline.

Kode jawaban mengikuti dokumen sumber (mis. `Sering`, `Tidak pernah`,
`Jarang/tidak pernah`, `Ya`, `Belum`, `Tidak tahu`, `Belum menstruasi`).

**Penting:** expected output adalah baseline AI-proposed, bukan persetujuan
klinis. Tidak ada `needs_attention`, `hb_test_recommended`,
`urgent_evaluation`, `test_hb`, `urgent`, diagnosis, atau dosis TTD.

## Ringkasan

| # | Fokus | Expected output | Rule utama |
|---|---|---|---|
| 1 | Tanpa keluhan/faktor risiko | in_scope; ready; no_specific; Hb not_available; general_education | R-STAT-002 |
| 2 | Satu keluhan lelah | findings_reported; discuss_with_health_worker | R-SYM-001, R-FUP-001 |
| 3 | Beberapa keluhan | cluster Q4–Q6 + Q7 terpisah; discuss | R-SYM-005, R-FUP-001 |
| 4 | Keluhan + Q15 | findings_reported; discuss; tanpa tes Hb | R-MEN-002, R-FUP-001 |
| 5 | Pola makan kurang | findings_reported; general_education | R-DIET-001/002/004 |
| 6 | Pembatasan makan | finding; general_education | R-DIET-003 |
| 7 | TTD rutin | no_specific; general_education | R-TTD-002 |
| 8 | TTD tidak diminum | finding; general_education | R-TTD-002 |
| 9 | Hb 125 + keluhan | at_or_above_reference; discuss | R-HB-003, R-FUP-001 |
| 10 | Hb 115 | below_reference_mild; discuss | R-HB-001, R-FUP-001 |
| 11 | Hb 75 | below_reference_severe; clinical_assessment_recommended | R-HB-002, R-FUP-002 |
| 12 | Hb tidak tersedia + keluhan | not_available; findings; discuss; tanpa tes otomatis | R-HB-004, R-FUP-001 |
| 13 | Hb invalid | invalid; general_education | R-INS-005, R-HB-004 |
| 14 | Hb historis 118 | mild; discuss; tanpa cutoff masa berlaku | R-HB-001, R-HB-004 |
| 15 | Belum menstruasi | no_specific; Q14/Q15 tidak ditafsirkan | R-INS-003 |
| 16 | Kontradiksi TTD | contradictory_warning; warning | R-INS-002, R-TTD-003 |
| 17 | Kontradiksi Q2/Q3 | contradictory_warning | R-INS-002 |
| 18 | Q18 tidak, Q19 terisi | hb unverified; warning; general_education | R-INS-002, R-INS-004 |
| 19 | Anthro tidak lengkap | data mentah; tanpa kesimpulan gizi | R-ANT-002 |
| 20 | Anthro + diet | data mentah + finding diet; bukan anemia | R-ANT-001, R-DIET-001 |
| 21 | Kombinasi | findings; Hb not_available; discuss; tanpa tes otomatis | R-FUP-001 |
| 22 | Data wajib kosong | insufficient; insufficient_data; general_education | R-INS-001, R-STAT-001 |
| 23 | Q5 saja | finding; discuss | R-SYM-002, R-FUP-001 |
| 24 | Q6 saja | finding; discuss | R-SYM-003, R-FUP-001 |
| 25 | Q7 saja | finding; general_education | R-SYM-004 |
| 26 | TTD tidak pernah diterima | finding; general_education | R-TTD-001 |
| 27 | Hb 95 | below_reference_moderate; discuss | R-HB-001, R-FUP-001 |
| 28 | Usia 11 | out_of_scope; not_assessed/not_applicable; tanpa hasil klinis | R-SCOPE-001, R-STAT-004 |
| 29 | Usia 16 | out_of_scope; not_assessed/not_applicable; tanpa hasil klinis | R-SCOPE-001, R-STAT-004 |
| 30 | Hb tepat 120 | at_or_above_reference; general_education | R-HB-003 |
| 31 | Batas severity | 119/110/109/80/79 dipetakan sesuai severity | R-HB-001/002 |
| 32 | Hb 120 g/dL | invalid/karantina kesalahan satuan; nilai mentah dipertahankan | R-INS-006, R-HB-004 |

## Detail Skenario

### Skenario 1 — Tanpa keluhan/faktor risiko
- Q1=13; Q2=Ya; Q3=12; Q4–Q7=Tidak pernah; Q8–Q10=Setiap hari; Q11=Tidak pernah;
  Q12=Tidak; Q13=Tidak pernah; Q14=Ya; Q15=Tidak; Q16=Ya; Q17=Selalu/rutin;
  Q18=Tidak; Q19=—; Q20=—.
- Output: `in_scope`; `ready`; `no_specific_findings`; `hb not_available`;
  `general_education`.
- Tidak boleh: menyatakan sehat/bebas anemia.

### Skenario 2 — Satu keluhan
- Q4=Sering; lainnya tanpa risiko; Q18=Tidak.
- Output: `findings_reported`; finding `reported_frequent_fatigue`;
  `discuss_with_health_worker`.
- Batas: keluhan tidak spesifik; bukan diagnosis.

### Skenario 3 — Beberapa keluhan
- Q4=Sering; Q5=Sering; Q6=Kadang-kadang; Q7=Sering; lainnya tanpa risiko.
- Output: satu finding klaster Q4–Q6; Q7 finding terpisah; `findings_reported`;
  `discuss_with_health_worker`.
- Tidak boleh: menghitung Q7 sebagai bagian klaster atau double counting.

### Skenario 4 — Keluhan + perdarahan lebih berat
- Q4=Sering; Q15=Ya; Q14=Tidak; Q18=Tidak.
- Output: findings keluhan + `reported_heavier_or_longer_menstruation`;
  `discuss_with_health_worker`.
- Tidak boleh: tes Hb otomatis, label HMB/menoragia, atau `hb_test_recommended`.

### Skenario 5 — Pola makan kurang
- Q8=1–2 kali seminggu; Q9=Jarang/tidak pernah; Q10=1–2 kali seminggu;
  Q13=Sering; lainnya tanpa keluhan.
- Output: findings protein hewani rendah, sayur/buah rendah, teh/kopi;
  `findings_reported`; `general_education`.
- Tidak boleh: skor diet, diagnosis defisiensi besi, atau tes Hb otomatis.

### Skenario 6 — Pembatasan makan
- Q12=Ya; Q11=Sering; Q8=Jarang/tidak pernah; Q4=Kadang-kadang.
- Output: `reported_dietary_risk_pattern` dan
  `lower_reported_animal_protein_frequency`; `general_education`.
- Tidak boleh: menetapkan gangguan makan atau anemia.

### Skenario 7 — TTD rutin
- Q16=Ya; Q17=Selalu/rutin; tidak ada keluhan/faktor risiko.
- Output: `no_specific_findings`; `general_education`.
- Tidak boleh: menganggap TTD menyingkirkan anemia.

### Skenario 8 — TTD tidak diminum
- Q16=Ya; Q17=Tidak pernah diminum.
- Output: `reported_ttd_adherence_gap`; `general_education`.
- Tidak boleh: menyalahkan, mengubah regimen, atau memberi dosis.

### Skenario 9 — Hb ≥120 + keluhan
- Q19=12.5 g/dL (125 g/L); Q4=Sering; Q18=Ya.
- Output: `at_or_above_reference`; finding keluhan; `findings_reported`;
  `discuss_with_health_worker`.
- Batas: Hb tidak menyingkirkan defisiensi besi.

### Skenario 10 — Hb <120
- Q19=11.5 g/dL (115 g/L); Q18=Ya; tanpa keluhan/faktor risiko.
- Output: `below_reference_mild`; `discuss_with_health_worker`.
- Tidak boleh: tes ulang otomatis atau `hb_test_recommended`.

### Skenario 11 — Hb berat
- Q19=7.5 g/dL (75 g/L); Q18=Ya.
- Output: `below_reference_severe`; `clinical_assessment_recommended`.
- Tidak boleh: `urgent_evaluation`, emergency, atau diagnosis etiologi.

### Skenario 12 — Hb tidak tersedia
- Q18=Tidak; Q19=—; Q4=Sering; Q15=Ya.
- Output: `not_available`; findings keluhan/Q15; `findings_reported`;
  `discuss_with_health_worker`.
- Tidak boleh: tes Hb otomatis, `hb_test_recommended`, atau menganggap normal.

### Skenario 13 — Hb tidak valid
- Q18=Ya; Q19=`-5` atau `abc`.
- Output: `invalid`; tidak ada interpretasi Hb; `general_education`.
- Tidak boleh: menebak nilai atau menampilkan normal.

### Skenario 14 — Hb tanggal lama
- Q18=Ya; Q19=11.8 g/dL (118 g/L) dengan tanggal lama.
- Output: `below_reference_mild`; `discuss_with_health_worker`; tanggal adalah
  konteks historis.
- Tidak boleh: cutoff 6/12 bulan, status `expired`, atau tes ulang otomatis.

### Skenario 15 — Belum menstruasi
- Q1=13; Q2=Belum; Q3=Belum menstruasi; Q14=Belum menstruasi;
  Q15=Belum menstruasi; Q4–Q7=Tidak pernah; Q16=Ya; Q17=Selalu/rutin;
  Q18=Tidak; Q8–Q13 tanpa risiko.
- Output: Q14/Q15 tidak ditafsirkan; `no_specific_findings`;
  `general_education`.

### Skenario 16 — Kontradiksi TTD
- Q16=Ya; Q17=Belum pernah menerima TTD.
- Output: `contradictory_warning`; `ttd_consistency_warning`; jawaban asli
  dipertahankan; `general_education`.
- Tidak boleh: menimpa jawaban atau membuat diagnosis.

### Skenario 17 — Kontradiksi menstruasi
- Q2=Belum; Q3=12 tahun; Q14/Q15=Belum menstruasi; tanpa temuan lain.
- Output: `contradictory_warning`; warning; `no_specific_findings`.
- Tidak boleh: menimpa jawaban asli.

### Skenario 18 — Q18 tidak tetapi Q19 terisi
- Q18=Tidak; Q19=11.0 g/dL (110 g/L).
- Output: `hb unverified`; `contradictory_warning`; nilai tidak diinterpretasi
  sebagai hasil terkonfirmasi; `general_education`.
- Tidak boleh: `below_reference_mild` dari Hb yang tidak terkonfirmasi.

### Skenario 19 — Anthro tidak lengkap
- Q20 hanya BB; Q1=13.
- Output: data antropometri mentah; tidak ada kesimpulan gizi/anemia;
  `no_specific_findings` bila data lain normal; `general_education`.

### Skenario 20 — Anthro + pola makan
- Q1=13; BB/TB tersedia; Q8=Jarang/tidak pernah.
- Output: data antropometri mentah + finding diet; `findings_reported`;
  `general_education`.
- Tidak boleh: kategori BMI/LILA untuk anemia.

### Skenario 21 — Kombinasi
- Q4=Sering; Q7=Sering; Q15=Ya; Q16=Ya; Q17=Kadang-kadang; Q18=Tidak.
- Output: findings keluhan/Q15/TTD gap; Hb `not_available`;
  `findings_reported`; `discuss_with_health_worker`.
- Tidak boleh: `hb_test_recommended` atau tes Hb otomatis.

### Skenario 22 — Data wajib kosong
- Q1–Q18 banyak kosong; Q19 kosong.
- Output: `insufficient`; `insufficient_data`; `general_education`.
- Tidak boleh: menyimpulkan sehat atau anemia.

### Skenario 23 — Satu keluhan lemas (Q5)
- Q5=Sering; Q4/Q6/Q7=Tidak pernah; tidak ada faktor risiko lain; Q18=Tidak.
- Output: finding `reported_frequent_low_energy`; `discuss_with_health_worker`.

### Skenario 24 — Satu keluhan pusing/sakit kepala (Q6)
- Q6=Sering; Q4/Q5/Q7=Tidak pernah; tidak ada faktor risiko lain; Q18=Tidak.
- Output: finding `reported_frequent_dizziness_or_headache`;
  `discuss_with_health_worker`.

### Skenario 25 — Hanya sulit konsentrasi (Q7)
- Q7=Sering; Q4–Q6=Tidak pernah; tidak ada faktor risiko lain; Q18=Tidak.
- Output: finding `reported_frequent_concentration_difficulty`;
  `findings_reported`; `general_education`.
- Tidak boleh: Q7 memicu konsultasi tunggal atau klaster.

### Skenario 26 — TTD tidak pernah diterima
- Q16=Tidak; Q17=Belum pernah menerima TTD; tidak ada keluhan/faktor risiko
  lain; Q18=Tidak.
- Output: finding `reported_never_received_ttd`; Q17 `never_received` disimpan
  sebagai konteks, bukan finding baru; `general_education`.
- Tidak boleh: status besi, penyebab anemia, atau dosis TTD.

### Skenario 27 — Hb sedang (95 g/L)
- Q19=9.5 g/dL (95 g/L); Q18=Ya; tanpa keluhan/faktor risiko lain.
- Output: `below_reference_moderate`; `discuss_with_health_worker`.
- Tidak boleh: tes ulang otomatis atau urgent.

### Skenario 28 — Usia 11
- Q1=11; data lain lengkap dan valid.
- Output: `out_of_scope`; `data_status=not_assessed`;
  `screening_summary=not_applicable`; `hb_assessment=not_assessed`;
  `follow_up=not_applicable`; findings/warnings kosong; pesan administratif.
- Tidak boleh: memakai cutoff 120, menandai `insufficient_data`, atau
  menampilkan `no_specific_findings`.

### Skenario 29 — Usia 16
- Q1=16; data lain lengkap dan valid.
- Output: `out_of_scope`; `data_status=not_assessed`;
  `screening_summary=not_applicable`; `hb_assessment=not_assessed`;
  `follow_up=not_applicable`; findings/warnings kosong; pesan administratif.
- Tidak boleh: memakai cutoff dewasa atau menyimpulkan kondisi kesehatan.

### Skenario 30 — Hb tepat 120
- Q19=12.0 g/dL (120 g/L); Q18=Ya; tanpa keluhan.
- Output: `at_or_above_reference`; `general_education`.
- Tidak boleh: `below_reference` atau anemia.

### Skenario 31 — Batas severity
- Subkasus Hb 119, 110, 109, 80, 79 g/L dengan Q18=Ya.
- Output: 119/110 = mild; 109/80 = moderate; 79 = severe.
- Follow-up: mild/moderate = `discuss_with_health_worker`; severe =
  `clinical_assessment_recommended`.
- Tidak boleh: klasifikasi urgent/emergency.

### Skenario 32 — Hb 120 g/dL
- Q19=120 g/dL; Q18=Ya.
- Output: `invalid`/dikarantina sebagai kemungkinan kesalahan satuan; nilai
  mentah dipertahankan; tidak diinterpretasi; `general_education`.
- Tidak boleh: membaca 120 g/dL sebagai 120 g/L, membatasi nilai valid lain
  dengan ambang klinis buatan, atau menampilkan normal.
- Batas: nilai ≥100 g/dL adalah penjaga satuan sementara; belum ada validasi
  rentang manual alat.

## Kasus Hardening Stage 6.3.3

Kasus tambahan ini memisahkan kelengkapan kuesioner dari Hb. `Q1=13` dan
`Q18=Ya`; Q2–Q17 dibiarkan kosong kecuali disebutkan. `screening_summary` tetap
`insufficient_data` sesuai R-STAT-001, sementara `hb_assessment` dan `follow_up`
tetap dihitung dari Hb valid. Keputusan ini provisional dan
`PENDING_CLINICAL_REVIEW`.

| # | Hb | Data | Expected |
|---|---|---|---|
| H-01 | 7.5 g/dL (75 g/L) | Q2–Q17 kosong | `insufficient`; `insufficient_data`; `below_reference_severe`; `clinical_assessment_recommended` |
| H-02 | 9.5 g/dL (95 g/L) | Q2–Q17 kosong | `insufficient`; `insufficient_data`; `below_reference_moderate`; `discuss_with_health_worker` |
| H-03 | 11.5 g/dL (115 g/L) | Q2–Q17 kosong | `insufficient`; `insufficient_data`; `below_reference_mild`; `discuss_with_health_worker` |
| H-04 | kosong | Q2–Q17 kosong; Q18=Ya | `insufficient`; `insufficient_data`; `not_available`; `general_education` |
| H-05 | kosong | kuesioner lengkap | `ready`; `no_specific_findings`; `not_available`; `general_education` |

Tidak boleh: menghapus follow-up Hb valid karena data tidak lengkap; membuat
`urgent_evaluation`; membuat tes Hb otomatis; atau menganggap Hb kosong normal.

## Cakupan Aturan

| Kelompok | Skenario | Catatan |
|---|---|---|
| R-SCOPE-001, R-STAT-004 | 28, 29 | Cakupan 12–15; out-of-scope administratif |
| R-INS-001–006 | 13, 15, 16, 17, 18, 22, 32 | Validasi, kontradiksi, Hb tidak valid |
| R-SYM-001–005 | 2, 3, 23, 24, 25 | Q5/Q6/Q7 terisolasi; Q7 tidak masuk klaster |
| R-DIET-001–004 | 5, 6, 20 | Deskriptif; tanpa skor/ambang |
| R-MEN-001/002 | 4, 15 | Konteks; bukan HMB/diagnosis |
| R-TTD-001–003 | 7, 8, 16, 21, 26 | Q17 never_received bukan finding baru |
| R-HB-001–004 | 9–14, 18, 27, 30–32 | Termasuk unit, batas 120, severity, historis |
| R-ANT-001/002 | 19, 20 | Data mentah; tanpa kategori anemia |
| R-STAT-001–003, R-FUP-001–003 | 1–6, 8, 11, 12, 20–27 | Ringkasan dan follow-up non-diagnostik |

**Batas cakupan:** R-HB-001 tidak dapat menguji kehamilan, elevasi, merokok,
jenis sampel, atau merek alat karena data itu tidak dikumpulkan. `out_of_scope`
tidak menghasilkan hasil klinis. Tidak ada skenario yang boleh memakai
`needs_attention`, `hb_test_recommended`, `urgent_evaluation`, `test_hb`, atau
`urgent`.

## Catatan Verifikasi
- Semua expected output adalah baseline AI-proposed dan belum disetujui klinis.
- Skenario hanya menguji logika; bukan bukti validitas klinis.
- Unit Q19 adalah g/dL dengan nilai g/L dalam tanda kurung.
- Cutoff/severity S1/S2 terverifikasi, tetapi kehamilan, penyesuaian WHO, TTD,
  dan protokol kegawatdaruratan tetap di luar baseline.
- Q19/Q20 opsional; ketiadaannya tidak boleh menghasilkan normal atau tes ulang
  otomatis.
- Stage 6.3.3 menambahkan kasus hardening H-01–H-05 (Hb valid dengan kuesioner
  tidak lengkap) dan penjaga satuan ≥100 g/dL; tidak ada batas atas Hb klinis
  universal.
