# HEMOSYS — Screening Recommendation Catalog

**Versi:** 1.0-draft  
**Status:** katalog tema rekomendasi; teks final harus ditinjau tenaga kesehatan
dan tidak boleh memberi diagnosis, obat, atau dosis.

## 1. Prinsip
- Rekomendasi dipilih rule engine berdasarkan rule ID/finding.
- LLM hanya menyampaikan rekomendasi yang disetujui; tidak mengarang isi.
- Rekomendasi tidak menetapkan diagnosis.
- Tingkat urgensi harus mengikuti keselamatan responden.

## 2. Kategori
1. Edukasi umum.
2. Perbaikan kebiasaan makan.
3. Edukasi TTD berdasarkan kebijakan resmi.
4. Anjuran pemeriksaan Hb.
5. Konsultasi tenaga kesehatan.
6. Evaluasi medis segera.

## 3. Katalog

| ID | Kategori | Pemicu (rule) | Tema teks (belum final) | Sumber | Status |
|---|---|---|---|---|---|
| REC-GEN-001 | Edukasi umum | Semua status | Penjelasan bahwa ini skrining awal, bukan diagnosis; gejala tidak spesifik | S3 | EVIDENCE_SUPPORTED |
| REC-GEN-002 | Edukasi umum | `insufficient_data` | Menjelaskan data yang belum lengkap dan mengapa belum dapat disimpulkan | Logika | DEVELOPER_PROPOSED |
| REC-DIET-001 | Perbaikan gizi | R-DIET-001/002 | Makan beragam, kaya zat besi (daging tanpa lemak, ikan, unggas, kacang, sayur hijau, sereal fortifikasi) | S3 | EVIDENCE_SUPPORTED |
| REC-DIET-002 | Perbaikan gizi | R-DIET-004 | Kombinasikan makanan kaya besi dengan sumber vitamin C; hindari teh/kopi dekat waktu makan | S3 | EVIDENCE_SUPPORTED |
| REC-DIET-003 | Perbaikan gizi | R-DIET-003 | Makan teratur; hindari pembatasan makan berlebihan; konsultasikan pola makan bila perlu | S3 | NEEDS_CLINICAL_REVIEW |
| REC-TTD-001 | Edukasi TTD | R-TTD-001/002 | Edukasi pentingnya TTD sesuai program; ikuti arahan petugas | Program resmi | NEEDS_CLINICAL_REVIEW |
| REC-TTD-002 | Edukasi TTD | R-TTD-003 | Klarifikasi konsistensi TTD; jangan menuduh | Logika | DEVELOPER_PROPOSED |
| REC-HB-001 | Anjuran Hb | R-STAT-002 | Lakukan pemeriksaan Hb untuk memperjelas status | S1–S3 | DEVELOPER_PROPOSED |
| REC-HB-002 | Anjuran Hb | R-HB-004 | Hb lama/tidak lengkap; pertimbangkan pemeriksaan ulang sesuai anjuran tenaga kesehatan | S3 | NEEDS_CLINICAL_REVIEW |
| REC-CARE-001 | Konsultasi | R-STAT-003/R-SYM-005 | Bicarakan keluhan dengan tenaga kesehatan bila berlanjut/mengganggu | S3 | EVIDENCE_SUPPORTED |
| REC-CARE-002 | Konsultasi | R-MEN-002 | Keluhan perdarahan menstruasi lebih berat perlu asesmen tenaga kesehatan | S3, S5 | NEEDS_CLINICAL_REVIEW |
| REC-URG-001 | Evaluasi segera | R-STAT-001 (Hb berat) | Segera cari bantuan tenaga kesehatan; jangan menunda | S2, S3 | NEEDS_CLINICAL_REVIEW |
| REC-URG-002 | Evaluasi segera | R-URG-001 (tanda bahaya eksplisit) | Protokol rujukan segera; belum diimplementasikan karena instrumen belum menanyakan red flags | S3 | NOT_IMPLEMENTED |

## 4. Triage Urgensi

| Urgensi | Kondisi usulan | Catatan |
|---|---|---|
| `routine` | `no_specific_findings` | Edukasi umum |
| `attention` | `needs_attention` | Edukasi + observasi |
| `test_hb` | `hb_test_recommended` | Anjuran tes Hb |
| `urgent` | Hb berat atau tanda bahaya eksplisit | `NEEDS_CLINICAL_REVIEW` |

Tanda bahaya harus berasal dari jawaban eksplisit, bukan kombinasi gejala tidak
spesifik. Kuesioner saat ini belum memuat pertanyaan tanda bahaya; karena itu
`urgent` hanya boleh dipicu Hb berat atau hasil asesmen tenaga kesehatan.

## 5. Larangan
- Tidak menetapkan dosis/jadwal TTD.
- Tidak membuat protokol diagnosis/pengobatan.
- Tidak menunda pertolongan medis.
- Tidak menyatakan responden sehat/tidak anemia dari kuesioner.
- Tidak memberi label menoragia dari Q15 subjektif.

## 6. Status
Semua teks final rekomendasi wajib ditinjau tenaga kesehatan; yang bertanda
`NEEDS_CLINICAL_REVIEW`/`NOT_IMPLEMENTED` belum boleh ditampilkan ke pengguna.