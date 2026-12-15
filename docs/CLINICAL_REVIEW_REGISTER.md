# HEMOSYS — Clinical Review Register

**Versi:** 1.0-draft  
**Status:** daftar keputusan yang memerlukan persetujuan tenaga kesehatan.
Persetujuan umum atas konsep sistem **bukan** persetujuan atas setiap cutoff,
aturan, kategori, atau rekomendasi di bawah.

| ID | Pertanyaan/Keputusan | Rekomendasi pengembang | Bukti tersedia | Risiko jika salah | Persetujuan diperlukan | Status |
|---|---|---|---|---|---|---|
| CR-001 | Kesesuaian kuesioner frontend dengan `kuesioner sirani 1.docx` | Selaraskan frontend dengan sumber sebelum rule engine | `CLINICAL_EVIDENCE_BASE.md` §5 | Rule engine salah input; hasil tidak valid | Tim medis + pemilik instrumen | OPEN |
| CR-002 | Pemetaan jawaban → finding code | Gunakan finding deskriptif tanpa bobot | S3; logika instrumen | Label berlebihan/false positive | Tenaga kesehatan | OPEN |
| CR-003 | Definisi kategori skrining (4 vs 5) | Tambah `no_specific_findings`; pisahkan status Hb | Desain pengembang | Kategori menyesatkan | Tenaga kesehatan | OPEN |
| CR-004 | Ambang Hb 12–15 tahun | Hb < 120 g/L (non-hamil) | S1, S2 | Cutoff salah per usia/status | Tenaga kesehatan | NEEDS_REVIEW |
| CR-005 | Tingkat keparahan Hb | Ringan 110–119; sedang 80–109; berat <80 | S2 (perlu cek S1) | Wording severity berlebihan | Tenaga kesehatan | NEEDS_REVIEW |
| CR-006 | Faktor penyesuaian Hb (ketinggian, merokok, kehamilan) | Tampilkan keterbatasan; jangan sesuaikan otomatis | S1, S3 | Interpretasi salah | Tenaga kesehatan | OPEN |
| CR-007 | Batas waktu Hb dianggap terkini | Belum ditetapkan; tandai historis bila tidak yakin | S3 | Hasil lama dipakai seolah terkini | Tenaga kesehatan | OPEN |
| CR-008 | Kalimat Hb normal | Jangan gunakan “normal”; gunakan “di atas ambang rujukan” | S3 | Jaminan palsu | Tenaga kesehatan | OPEN |
| CR-009 | Interpretasi Q15 (lebih banyak/lama) | Jangan label menoragia; hanya laporan | S3, S5 | Diagnosis subjektif | Tenaga kesehatan | OPEN |
| CR-010 | Kuesioner tidak memuat tanda bahaya | Tambah pertanyaan red flag sebelum triage urgent | S3 | Keterlambatan rujukan | Tenaga kesehatan + pemilik instrumen | OPEN |
| CR-011 | Pemicu `urgent_evaluation` | Hb berat atau red flag eksplisit; bukan gejala umum | S2, S3 | Alarm palsu atau keterlambatan | Tenaga kesehatan | NEEDS_REVIEW |
| CR-012 | Anjuran pemeriksaan Hb | Trigger bila risiko + Hb tidak ada/invalid/lama | S1–S3 | Tes berlebih/kurang | Tenaga kesehatan | OPEN |
| CR-013 | Rekomendasi TTD (teks) | Edukasi sesuai program resmi | Pedoman Kemenkes belum diverifikasi | Informasi salah | Tenaga kesehatan + Kemenkes | OPEN |
| CR-014 | Dosis/jadwal TTD | **Tidak ditetapkan** di sistem | Belum ada | Bahaya klinis | Tenaga kesehatan | BLOCKED |
| CR-015 | Katalog “next steps” approved | Wajib katalog server-side | Desain; `AI_INTEGRATION.md` | Saran berbahaya | Tenaga kesehatan | OPEN |
| CR-016 | Katalog edukasi approved | Hanya artikel approved | Stage 4.6 review pending | Edukasi belum tervalidasi | Tenaga kesehatan | OPEN |
| CR-017 | Penggunaan age band untuk gaya bahasa | Hanya gaya bahasa, bukan gating | `PENDING_DECISIONS.md` | Diskriminasi/privasi | Pemilik program | OPEN |
| CR-018 | Validitas BMI-for-age/LILA | Gunakan referensi WHO; bukan bukti anemia | S4 | Kesimpulan anemia salah | Tenaga kesehatan | OPEN |
| CR-019 | Perlakuan jawaban kosong/tidak tahu | Bukan negatif; `insufficient_data` bila perlu | Logika | False negative | Tenaga kesehatan | OPEN |
| CR-020 | Penanganan inkonsistensi | Warning + klarifikasi; jangan menimpa | Logika instrumen | Data salah | Tenaga kesehatan | OPEN |
| CR-021 | Urutan prioritas status | urgent > hb_test > attention > no_specific > insufficient | Desain | Prioritas salah | Tenaga kesehatan | OPEN |
| CR-022 | Evaluator semantik output AI | Tolak diagnosis/dosis/kategori | `AI_INTEGRATION.md` | Output berbahaya | Tenaga kesehatan + safety reviewer | OPEN |
| CR-023 | Consent/transparency AI untuk remaja | Jelaskan pemrosesan AI sebelum aktif | `PENDING_DECISIONS.md` §5 | Pelanggaran privasi | Hukum/institusi | OPEN |
| CR-024 | Prompt version & model | Simpan versi; jangan log data sensitif | Stage 6.1 foundation | Auditability | Pemilik program | OPEN |
| CR-025 | Kalibrasi/validasi rule engine | Uji retrospektif sebelum produksi | Skenario sintetis | Klaim berlebihan | Tenaga kesehatan | OPEN |

## Status Ringkas
- **BLOCKED:** CR-014 (dosis/jadwal TTD).
- **NEEDS_REVIEW:** CR-004, CR-005, CR-011.
- **OPEN:** sisanya.

Tidak ada item di atas yang dianggap disetujui sampai ada bukti persetujuan
tertulis dari tenaga kesehatan/pemilik program.