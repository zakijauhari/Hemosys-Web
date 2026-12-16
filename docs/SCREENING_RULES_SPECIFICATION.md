# HEMOSYS — Screening Rules Specification

**Versi:** 1.4-draft (Stage 6.3.3 — safety and contract hardening)  
**Basis:** `kuesioner sirani 1.docx` (20 pertanyaan), `CLINICAL_EVIDENCE_BASE.md`,
`SCREENING_RELATIONSHIP_MATRIX.md`, `CLINICAL_DECISION_WORKSHEET.md`.  
**Status:** baseline AI-proposed; bukan persetujuan klinis. Seluruh 34 keputusan
tetap `PENDING_CLINICAL_REVIEW`. Implementasi hanya boleh mengikuti batas di
bawah; kategori risiko tunggal, tes Hb otomatis, dan triage urgent tidak
diimplementasikan.

**Stage 6.3.1:** model satu kategori diganti keluaran multidimensi. Riwayat
telaah Stage 6.2.5 ada di worksheet §13 dan log §7; disposition final per ID ada
di worksheet §14.2. Status perencanaan:
`PARTIALLY_READY_FOR_RULE_ENGINE_IMPLEMENTATION`.

**Stage 6.3.3:** hardening kontrak tanpa persetujuan klinis. Responden
`out_of_scope` memakai status administratif `not_assessed`/`not_applicable`.
Validasi teknis Hb dipisahkan dari interpretasi klinis; tidak ada batas atas
klinis universal. Nilai tiga digit g/dL seperti `120 g/dL` dikarantina sebagai
kemungkinan kesalahan satuan, bukan temuan Hb. Kelengkapan kuesioner tidak
menghapus assessment Hb valid atau follow-up yang dipicu Hb. Seluruh keputusan
tetap `PENDING_CLINICAL_REVIEW`.

## 1. Prinsip

- Tidak ada skor total, bobot, atau ambang numerik arbitrer.
- Rule engine menghasilkan temuan deskriptif dan status struktural, bukan
  diagnosis.
- Kualitas data, cakupan, temuan Hb, dan tindak lanjut dipisahkan.
- Hb valid dipisahkan dari keluhan, pola makan, menstruasi, dan antropometri.
- Gejala/pola makan tidak pernah menjadi diagnosis atau bukti anemia.
- Setiap aturan memiliki ID, kondisi, temuan, alasan, sumber, batas, dan uji.
- AI hanya menjelaskan; AI tidak menentukan status atau menambah temuan.

## 2. Model Keluaran

```json
{
  "scope_status": "in_scope | out_of_scope",
  "data_status": "ready | insufficient | contradictory_warning | not_assessed",
  "screening_summary": "insufficient_data | no_specific_findings | findings_reported | not_applicable",
  "hb_assessment": "not_available | invalid | unverified | at_or_above_reference | below_reference_mild | below_reference_moderate | below_reference_severe | not_assessed",
  "pregnancy_status": "not_assessed",
  "findings": ["finding_code"],
  "consistency_warnings": ["warning_code"],
  "follow_up": "general_education | discuss_with_health_worker | clinical_assessment_recommended | not_applicable"
}
```

| Field | Arti |
|---|---|
| `scope_status` | `out_of_scope` bersifat administratif dan tidak menghasilkan interpretasi klinis. |
| `data_status` | Kualitas/kelengkapan data; `insufficient` hanya untuk Q1–Q18 wajib yang hilang/invalid; `not_assessed` hanya untuk `out_of_scope`. |
| `screening_summary` | Ringkasan non-diagnostik; `no_specific_findings` bukan “sehat” atau “bebas anemia”; `not_applicable` hanya untuk `out_of_scope`. |
| `hb_assessment` | Status Hb terpisah; `not_available`, `invalid`, dan `unverified` tidak pernah normal; `not_assessed` hanya untuk `out_of_scope`. |
| `findings` | Finding deskriptif dari jawaban/Hb; kosong untuk `out_of_scope`. |
| `consistency_warnings` | Kontradiksi; jawaban asli tidak ditimpa; kosong untuk `out_of_scope`. |
| `follow_up` | Tindak lanjut non-diagnostik; bukan triage darurat; `not_applicable` untuk `out_of_scope`. |

Untuk `out_of_scope`, keluaran administratif wajib:
`data_status=not_assessed`, `screening_summary=not_applicable`,
`hb_assessment=not_assessed`, `findings=[]`, `consistency_warnings=[]`, dan
`follow_up=not_applicable`. Tidak ada cutoff Hb, temuan, atau rekomendasi klinis.

Kode `consistency_warnings` kanonis:
- `menstruation_consistency_warning` — Q2/Q3 saling bertentangan.
- `ttd_consistency_warning` — Q16/Q17 saling bertentangan.
- `hb_consistency_warning` — Q19 terisi tetapi Q18 bukan `Ya`.
Kode ini bukan diagnosis dan tidak mengubah jawaban asli.

**Tidak dipakai dalam baseline:** `needs_attention`, `hb_test_recommended`,
`urgent_evaluation`, `test_hb`, `urgent`, diagnosis, skor, dosis, jadwal TTD,
atau protokol kegawatdaruratan.

## 3. Cakupan, Usia, dan Kehamilan

- Cakupan produk: perempuan usia 12–15 tahun inklusif.
- Usia di luar 12–15 → `scope_status=out_of_scope`; `data_status=not_assessed`,
  `screening_summary=not_applicable`, `hb_assessment=not_assessed`,
  `follow_up=not_applicable`; tidak menghitung cutoff Hb dan tidak memberi hasil
  klinis.
- Cutoff nonpregnant WHO 2024 `<120 g/L` hanya untuk usia 12–14 dan 15 tahun.
- Kehamilan tidak ditanyakan. `pregnancy_status` selalu `not_assessed`; jangan
  menyimpulkan nonpregnant dari usia atau status menstruasi.
- Jangan menambah pertanyaan kehamilan ke SIRANI tanpa persetujuan pemilik
  instrumen.

## 4. Hb

- Q19 memakai **g/dL**; konversi tepat satu kali: `g/dL × 10 = g/L`.
- 120 g/L adalah `at_or_above_reference`; anemia WHO adalah `<120 g/L`.
- Severity deskriptif: mild 110–119, moderate 80–109, severe <80 g/L.
- Hanya nilai valid, in-scope, dan nonpregnant yang boleh diinterpretasi dengan
  cutoff 120.
- Tidak ada koreksi elevasi/merokok, konversi kapiler-vena, atau klaim
  laboratorium; data itu tidak dikumpulkan.
- Validasi teknis (numerik, finite, positif) dipisahkan dari interpretasi
  klinis. Tidak ada batas atas klinis universal: nilai seperti 25,1 atau
  50 g/dL tidak otomatis invalid hanya karena besar.
- Nilai tiga digit g/dL (≥100, termasuk contoh 120 g/dL) dianggap kemungkinan
  kesalahan satuan g/L dan dikarantina sebagai `invalid`; nilai mentah tetap
  disimpan dan tidak diubah. Ini penjaga satuan, bukan ambang klinis.
- Nilai 12,0 g/dL tetap 120 g/L (`at_or_above_reference`); 120 g/dL tidak boleh
  dibaca sebagai 120 g/L.
- Q18 bukan `Ya`/tidak jelas → `unverified`; Q19 tidak valid → `invalid`; tidak
  ada nilai → `not_available`.
- Prioritas status: `invalid` (Q19 tidak valid/salah satuan) > `unverified`
  (Q18 bukan `Ya`) > `not_available` (Q19 kosong); hanya `Q18=Ya` + Q19 valid
  yang diinterpretasi.
- Q19/Q20 opsional. Hb tidak tersedia tidak menghambat seluruh keluaran, tetapi
  tidak boleh ditampilkan sebagai normal.
- `data_status=insufficient` tidak menghapus `hb_assessment` valid atau
  follow-up yang dipicu Hb. Kelengkapan kuesioner dan Hb adalah dimensi terpisah.
- Tidak ada batas waktu universal. Tanggal ditampilkan sebagai konteks historis.
- Tidak ada anjuran tes ulang otomatis, termasuk saat Hb sudah rendah.

## 5. Temuan dan Tindak Lanjut

- Q4–Q6 `Sering` membentuk satu klaster; Q7 tetap terpisah dan tidak menyulut
  follow-up tunggal.
- Q15 hanya laporan subjektif; jangan label HMB/menoragia.
- Q8–Q13 hanya frekuensi deskriptif; tanpa skor, bobot, atau ambang risiko.
- Q14 hanya konteks keteraturan; bukan diagnosis atau ukuran kehilangan darah.
- Q16/Q17 hanya riwayat penerimaan/kepatuhan yang dilaporkan; tanpa dosis,
  perubahan regimen, atau penilaian penyebab anemia.
- Antropometri hanya data mentah; tidak ada kategori BMI/LILA untuk anemia.
- `discuss_with_health_worker` bila Q4–Q6 `Sering`, Q15 `Ya`, atau Hb di bawah
  reference.
- `clinical_assessment_recommended` bila Hb severe <80 g/L; ini bukan
  kegawatdaruratan otomatis.
- Follow-up dipicu oleh temuan kuesioner yang valid atau Hb valid, bukan oleh
  `data_status`. Data tidak lengkap tidak menghapus follow-up Hb severe,
  moderat, atau ringan, tetapi tidak menciptakan follow-up tanpa pemicu.
- Selain itu `general_education`; bukan jaminan sehat.
- `out_of_scope` memakai `follow_up=not_applicable`; tidak ada follow-up klinis.

## 6. Tabel Aturan

Status rule: `IMPLEMENTATION_READY`, `IMPLEMENTATION_LIMITED`, `NOT_IMPLEMENTED`.

| Rule ID | Kondisi | Temuan/efek | Alasan | Sumber | Batas | Uji | Status |
|---|---|---|---|---|---|---|---|
| R-SCOPE-001 | Q1 <12 atau >15 | `scope_status=out_of_scope` | Batas produk | S1; S9; S10 | Tidak ada hasil klinis | Usia 11/16 | IMPLEMENTATION_LIMITED |
| R-INS-001 | Q1–Q18 wajib kosong/invalid | `data_status=insufficient`; `screening_summary=insufficient_data` | Data wajib tidak lengkap | Instrumen | Bukan status kesehatan; tidak menghapus Hb valid/follow-up Hb | Q1 kosong | IMPLEMENTATION_LIMITED |
| R-INS-002 | Q2/Q3, Q16/Q17, Q18/Q19 kontradiktif | `data_status=contradictory_warning`; warning; findings tetap | Konsistensi instrumen | Instrumen | Jangan menimpa jawaban | Kontradiksi Q16/Q17 | IMPLEMENTATION_LIMITED |
| R-INS-003 | Q2=`Belum` | Q14/Q15 tidak ditafsirkan | Aturan instrumen | Instrumen | Bukan perdarahan | Q2=Belum | IMPLEMENTATION_LIMITED |
| R-INS-004 | Q18=`Tidak`/`Tidak ingat` | `hb_assessment=unverified` bila ada nilai; `not_available` bila kosong | Hb tidak terkonfirmasi | Instrumen | Jangan anggap normal | Q18=Tidak + Q19 | IMPLEMENTATION_LIMITED |
| R-INS-005 | Q19 non-numerik/negatif/unit salah | `hb_assessment=invalid` | Validasi data | Instrumen | Jangan menebak nilai | Q19=`abc`/`-5` | IMPLEMENTATION_READY |
| R-INS-006 | Q19 tiga digit g/dL (≥100; mis. 120) atau di luar manual alat | `hb_assessment=invalid`; nilai dikarantina sebagai kemungkinan salah satuan | Validasi data | S12; B-04 | Tidak ada rentang klinis universal; nilai mentah dipertahankan | Q19=100/120/125 g/dL | IMPLEMENTATION_LIMITED |
| R-SYM-001 | Q4=`Sering` | `reported_frequent_fatigue` | Keluhan dilaporkan | S3 | Tidak spesifik | Q4 saja | IMPLEMENTATION_LIMITED |
| R-SYM-002 | Q5=`Sering` | `reported_frequent_low_energy` | Keluhan dilaporkan | S3 | Tidak spesifik | Q5 saja | IMPLEMENTATION_LIMITED |
| R-SYM-003 | Q6=`Sering` | `reported_frequent_dizziness_or_headache` | Keluhan dilaporkan | S3 | Tidak spesifik | Q6 saja | IMPLEMENTATION_LIMITED |
| R-SYM-004 | Q7=`Sering` | `reported_frequent_concentration_difficulty` | Keluhan umum | S3 | Tidak memicu status/follow-up tunggal | Q7 saja | IMPLEMENTATION_LIMITED |
| R-SYM-005 | ≥2 dari Q4–Q6=`Sering` | `reported_symptom_cluster` | Tumpang tindih | S3 | Bukan skor; Q7 terpisah | Q4+Q5 | IMPLEMENTATION_LIMITED |
| R-DIET-001 | Q8=`1–2 kali`/`Jarang` | `lower_reported_animal_protein_frequency` | Arah gizi | S3 | Frekuensi bukan asupan | Q8 rendah | IMPLEMENTATION_LIMITED |
| R-DIET-002 | Q9/Q10 `1–2 kali`/`Jarang` | `lower_reported_vegetable_or_fruit_frequency` | Arah gizi | S3 | Bukan status besi | Q9/Q10 rendah | IMPLEMENTATION_LIMITED |
| R-DIET-003 | Q11=`Sering`/Q12=`Ya` | `reported_dietary_risk_pattern` | Pola makan dilaporkan | S3 | Bukan gangguan makan | Q12=Ya | IMPLEMENTATION_LIMITED |
| R-DIET-004 | Q13=`Sering` | `reported_frequent_tea_coffee_near_meals` | Arah absorpsi | S3 | Bukan bukti status besi | Q13 saja | IMPLEMENTATION_LIMITED |
| R-MEN-001 | Q14=`Tidak` | `reported_irregular_menstruation` | Keteraturan dilaporkan | S3 | Bukan kehilangan darah | Q14=Tidak | IMPLEMENTATION_LIMITED |
| R-MEN-002 | Q15=`Ya` | `reported_heavier_or_longer_menstruation` | Perdarahan dilaporkan | S3; S5 | Bukan HMB/menoragia | Q15=Ya | IMPLEMENTATION_LIMITED |
| R-TTD-001 | Q16=`Tidak` | `reported_never_received_ttd` | Riwayat TTD | Instrumen | Bukan status besi | Q16=Tidak | IMPLEMENTATION_LIMITED |
| R-TTD-002 | Q17=`Kadang`/`Tidak pernah diminum` | `reported_ttd_adherence_gap` | Kepatuhan dilaporkan | S9; S10 | Bukan dosis/penyebab | Q17 gap | IMPLEMENTATION_LIMITED |
| R-TTD-003 | Q16/Q17 tidak konsisten | `ttd_consistency_warning` | Konsistensi | Instrumen | Klarifikasi, jangan menimpa | Q16=Tidak + Q17 rutin | IMPLEMENTATION_LIMITED |
| R-HB-001 | Hb valid, in-scope, <120 g/L | `below_reference_mild/moderate/severe` | Cutoff WHO | S1; S9 | Nonpregnant; tanpa penyesuaian | 119/110/109/80/79 | IMPLEMENTATION_LIMITED |
| R-HB-002 | Hb valid 110–119/80–109/<80 | Severity deskriptif | Severity WHO | S1; S9 | Bukan urgensi | Batas severity | IMPLEMENTATION_LIMITED |
| R-HB-003 | Hb valid ≥120 | `at_or_above_reference` | Cutoff WHO | S1; S9 | Bukan jaminan bebas anemia | 120/125 | IMPLEMENTATION_LIMITED |
| R-HB-004 | Hb tidak ada/invalid/tidak terkonfirmasi | `not_available`/`invalid`/`unverified` | Validasi data | Instrumen; S1 | Tidak pernah normal | Semua kasus | IMPLEMENTATION_READY |
| R-ANT-001 | Q20 terisi | Simpan BB/TB/LILA mentah | Data pengukuran | S4 | Tanpa kategori anemia/BMI | Q20 terisi | IMPLEMENTATION_LIMITED |
| R-ANT-002 | Q20 tidak lengkap | Tidak ada kesimpulan antropometri | Data tidak cukup | S4 | Bukan status gizi | Q20 parsial | IMPLEMENTATION_LIMITED |
| R-STAT-001 | Data tidak lengkap | `insufficient_data` | Kualitas data | Instrumen | Bukan status kesehatan | Q1–Q18 kosong | IMPLEMENTATION_LIMITED |
| R-STAT-002 | Data lengkap, tidak ada finding | `no_specific_findings` | Tidak ada temuan | Logika | Bukan sehat/bebas anemia | Tanpa finding | IMPLEMENTATION_LIMITED |
| R-STAT-003 | Ada finding | `findings_reported` | Temuan deskriptif | Logika | Bukan diagnosis | Q4 saja | IMPLEMENTATION_LIMITED |
| R-STAT-004 | Usia di luar cakupan | `out_of_scope`; `data_status=not_assessed`; `screening_summary=not_applicable`; `hb_assessment=not_assessed`; `follow_up=not_applicable` | Batas produk | S1; S9; S10 | Tanpa hasil klinis | Usia 11/16 | IMPLEMENTATION_LIMITED |
| R-FUP-001 | Q4–Q6 `Sering`, Q15 `Ya`, atau Hb below | `discuss_with_health_worker` | Konsultasi non-diagnostik | S3; S9; S15 | Bukan urgensi; tidak bergantung pada kelengkapan kuesioner | Trigger masing-masing | IMPLEMENTATION_LIMITED |
| R-FUP-002 | Hb severe <80 | `clinical_assessment_recommended` | Anemia berat perlu asesmen | S1; S9 | Bukan gawat darurat; tetap berlaku saat data kuesioner tidak lengkap | Hb 79 | IMPLEMENTATION_LIMITED |
| R-FUP-003 | Selain trigger di atas | `general_education` | Edukasi umum | S3 | Bukan jaminan sehat | Baseline | IMPLEMENTATION_LIMITED |

## 7. Kesesuaian Implementasi

Dapat direncanakan sekarang:
1. konversi `g/dL × 10` dan penanganan Hb tidak tersedia/invalid;
2. `scope_status`, `data_status`, dan `screening_summary`;
3. finding deskriptif dan klaster Q4–Q6 tanpa Q7;
4. `hb_assessment` untuk cakupan nonpregnant;
5. `discuss_with_health_worker` dan `clinical_assessment_recommended` non-urgent;
6. data antropometri mentah;
7. keluaran administratif `out_of_scope` dan tiga kode warning kanonis;
8. assessment/follow-up Hb independen dari kelengkapan kuesioner.

Belum boleh diimplementasikan:
1. diagnosis anemia atau kategori risiko tunggal;
2. `hb_test_recommended`, `needs_attention`, `urgent_evaluation`, `test_hb`,
   atau `urgent`;
3. cutoff kehamilan, koreksi elevasi/merokok, atau konversi kapiler-vena;
4. skor/bobot gejala, diet, atau antropometri;
5. dosis/jadwal TTD;
6. protokol red flags/kegawatdaruratan;
7. kategori BMI-for-age/LILA untuk anemia.

Rule engine domain sudah diimplementasikan pada Stage 6.3.2 dan di-hardening
pada Stage 6.3.3; integrasi aplikasi, `screening_results`, API, dan database
masih terpisah. Seluruh aturan tetap memerlukan persetujuan klinis.

## 8. Status Rule

- `IMPLEMENTATION_READY`: R-INS-005, R-HB-004.
- `IMPLEMENTATION_LIMITED`: seluruh rule lain di §6.
- `NOT_IMPLEMENTED`: `needs_attention`, `hb_test_recommended`,
  `urgent_evaluation`, `test_hb`, `urgent`, dan aturan dosis TTD.

AI tidak boleh menambah/menghapus finding, mengubah field, atau menghasilkan
nilai di luar enum. Output invalid → fallback non-AI.
