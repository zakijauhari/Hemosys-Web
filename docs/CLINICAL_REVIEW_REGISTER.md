# HEMOSYS — Clinical Review Register

**Versi:** 1.4 (Stage 6.3.1 — AI-proposed implementation baseline)  
**Tanggal verifikasi evidence:** 16 Desember 2026  
**Status:** daftar keputusan yang memerlukan persetujuan tenaga kesehatan.
Persetujuan umum atas konsep sistem **bukan** persetujuan atas setiap cutoff,
aturan, kategori, atau rekomendasi di bawah. Stage 6.3.1 menetapkan disposition
AI untuk perencanaan implementasi; seluruh 34 ID tetap
`PENDING_CLINICAL_REVIEW`.

**Disposition Stage 6.3.1:** `AI_APPROVED_FOR_IMPLEMENTATION` 2,
`AI_APPROVED_WITH_LIMITATIONS` 16, `AI_REVISED` 11, `AI_REJECTED` 2,
`AI_DEFERRED` 3. Rincian per ID dan model keluaran ada di worksheet §14;
disposition ini **bukan** persetujuan klinis.

**Persiapan review Stage 6.2.4–6.2.5 (historis):**
- 34 keputusan worksheet ada di `CLINICAL_DECISION_WORKSHEET.md`.
- Crosswalk ID worksheet (`A-01`–`F-06`) ke CR register ada di worksheet §10.
- Format dan riwayat review ada di `CLINICAL_REVIEW_LOG.md`; telaah AI final ada
  di worksheet §13 dan log §7.
- Status administratif register: `OPEN`, `NEEDS_CLINICAL_REVIEW`,
  `EVIDENCE_INSUFFICIENT`, `READY_FOR_APPROVAL`, `APPROVED`, `REJECTED`,
  `DEFERRED`. Status ini adalah status dokumen, **bukan** status AI.
- Status telaah AI: `ACCEPT_WITH_LIMITS` 22, `REVISE` 10, `REJECT` 1,
  `DEFER` 1. Ini juga **bukan** persetujuan klinis. Rekomendasi per ID tidak
  diduplikasi di register; sumber kanoniknya worksheet §13.2 dan log §7,
  dihubungkan melalui crosswalk worksheet §10.
- Status tenaga kesehatan: seluruh 34 ID `PENDING_CLINICAL_REVIEW`; tidak ada
  `CLINICIAN_APPROVED`, `CLINICIAN_REVISED`, `CLINICIAN_REJECTED`, atau
  `CLINICIAN_DEFERRED`.
- Istilah lama pada register: `NEEDS_REVIEW` = `NEEDS_CLINICAL_REVIEW`;
  `BLOCKED` = `EVIDENCE_INSUFFICIENT` (bila evidence kurang) atau
  `NEEDS_CLINICAL_REVIEW` (bila perlu keputusan).
- **Tidak ada item `APPROVED` tanpa persetujuan tertulis.** Regimen pencegahan
  program TTD (S9) bukan dosis terapi atau resep individual; CR-014/CR-030
  tetap `BLOCKED` untuk dosis/jadwal.

## 1. Disposition AI Stage 6.3.1 per ID

Tabel ini adalah ringkasan register untuk perencanaan implementasi. Sumber
kanonik keputusan operasional adalah worksheet §14.2; semua klinisi tetap
`PENDING_CLINICAL_REVIEW`.

| Disposition AI | ID | Dasar implementasi |
|---|---|---|
| `AI_APPROVED_FOR_IMPLEMENTATION` | B-01, B-05 | Konversi unit dan larangan menampilkan Hb tidak tersedia/invalid sebagai normal. |
| `AI_APPROVED_WITH_LIMITATIONS` | A-01, A-03, B-02, B-03, C-01, D-02, D-03, D-05, E-02, E-04, E-05, F-01, F-02, F-03, F-04, F-06 | Batas produk, cutoff nonpregnant, severity deskriptif, kualitas data, follow-up konsultatif, dan temuan deskriptif; tanpa diagnosis/urgensi/dosis. |
| `AI_REVISED` | A-02, A-04, B-04, B-06, C-02, C-03, C-05, C-07, D-04, E-03, F-05 | Keluaran diubah: `out_of_scope` administratif, validasi alat, tanpa tes ulang, tanpa kategori tunggal, tanpa urgent, tanpa angka TTD, data antropometri mentah. |
| `AI_REJECTED` | C-04, C-06 | Tidak mengimplementasikan anjuran tes Hb universal/otomatis dan klasifikasi `urgent_evaluation`. |
| `AI_DEFERRED` | B-07, D-01, E-01 | Masa berlaku Hb, trigger tes personal, dan pedoman TTD penuh belum dioperasionalkan. |

Tabel CR di bawah adalah snapshot administratif Stage 6.2.5. Status CR dan label
AI di dalamnya tidak otomatis berubah karena disposition AI; gunakan worksheet
A14.2 dan `CLINICAL_REVIEW_LOG.md` untuk disposition Stage 6.3.1 terbaru.

| ID | Pertanyaan/Keputusan | Rekomendasi pengembang | Bukti tersedia | Risiko jika salah | Persetujuan diperlukan | Status |
|---|---|---|---|---|---|---|
| CR-001 | Kesesuaian kuesioner frontend dengan `kuesioner sirani 1.docx` | Frontend sudah diselaraskan (Stage 6.2.1); perlu sign-off isi | `CLINICAL_EVIDENCE_BASE.md` §5; test 185/185 | Rule engine salah input bila ada perubahan tak tercatat | Tim medis + pemilik instrumen | OPEN (kode selaras; sign-off belum) |
| CR-002 | Pemetaan jawaban → finding code | Gunakan finding deskriptif tanpa bobot | S3; logika instrumen | Label berlebihan/false positive | Tenaga kesehatan | OPEN |
| CR-003 | Definisi kategori skrining (4 vs 5) | Tambah `no_specific_findings`; pisahkan status Hb | Desain pengembang | Kategori menyesatkan | Tenaga kesehatan | OPEN |
| CR-004 | Ambang Hb 12–15 tahun | Hb < 120 g/L (nonpregnant) | S1, S2 | Cutoff salah bila hamil/usia <12 | Tenaga kesehatan | NEEDS_REVIEW (cutoff terverifikasi; asumsi nonpregnant belum) |
| CR-005 | Tingkat keparahan Hb | Ringan 110–119; sedang 80–109; berat <80 | S1, S2 (2024 dan 2011 konsisten) | Wording severity/urgensi berlebihan | Tenaga kesehatan | NEEDS_REVIEW (angka terverifikasi; teks belum) |
| CR-006 | Faktor penyesuaian Hb (ketinggian, merokok, kehamilan) | Tampilkan keterbatasan; jangan sesuaikan otomatis | S1, S3 | Interpretasi salah | Tenaga kesehatan | OPEN |
| CR-007 | Batas waktu Hb dianggap terkini | Belum ditetapkan; tandai historis bila tidak yakin | S3 | Hasil lama dipakai seolah terkini | Tenaga kesehatan | OPEN (AI B-07 `DEFER`; jangan pakai ambang 12 bulan) |
| CR-008 | Kalimat Hb normal | Jangan gunakan “normal”; gunakan “di atas ambang rujukan” | S3 | Jaminan palsu | Tenaga kesehatan | OPEN |
| CR-009 | Interpretasi Q15 (lebih banyak/lama) | Jangan label menoragia; hanya laporan | S3, S5 | Diagnosis subjektif | Tenaga kesehatan | OPEN |
| CR-010 | Kuesioner tidak memuat tanda bahaya | Tambah pertanyaan red flag sebelum triage urgent | S3 | Keterlambatan rujukan | Tenaga kesehatan + pemilik instrumen | OPEN |
| CR-011 | Pemicu `urgent_evaluation` | Hb berat atau red flag eksplisit; bukan gejala umum | S2, S3 | Alarm palsu atau keterlambatan | Tenaga kesehatan | NEEDS_REVIEW |
| CR-012 | Anjuran pemeriksaan Hb | Trigger bila risiko + Hb tidak ada/invalid/lama | S1–S3 | Tes berlebih/kurang | Tenaga kesehatan | OPEN (AI C-04 `REJECT`; redesign) |
| CR-013 | Rekomendasi TTD (teks) | Edukasi sesuai program resmi; bukan dosis terapi | S6/S7/S9/S10 (program) | Informasi salah | Tenaga kesehatan + Kemenkes | OPEN (AI E-03 `ACCEPT_WITH_LIMITS`; bukan approval) |
| CR-014 | Dosis/jadwal TTD | **Tidak ditetapkan** di sistem | Permenkes 88/2014 metadata/status terverifikasi; isi teknis/dosis tidak diakses | Bahaya klinis | Tenaga kesehatan | BLOCKED (AI E-03 bukan approval) |
| CR-015 | Katalog “next steps” approved | Wajib katalog server-side | Desain; `AI_INTEGRATION.md` | Saran berbahaya | Tenaga kesehatan | OPEN |
| CR-016 | Katalog edukasi approved | Hanya artikel approved | Stage 4.6 review pending | Edukasi belum tervalidasi | Tenaga kesehatan | OPEN |
| CR-017 | Penggunaan age band untuk gaya bahasa | Hanya gaya bahasa, bukan gating | `PENDING_DECISIONS.md` | Diskriminasi/privasi | Pemilik program | OPEN |
| CR-018 | Validitas BMI-for-age/LILA | Gunakan referensi WHO; bukan bukti anemia | S4 | Kesimpulan anemia salah | Tenaga kesehatan | OPEN |
| CR-019 | Perlakuan jawaban kosong/tidak tahu | Bukan negatif; `insufficient_data` bila perlu | Logika | False negative | Tenaga kesehatan | OPEN |
| CR-020 | Penanganan inkonsistensi | Warning + klarifikasi; jangan menimpa | Logika instrumen | Data salah | Tenaga kesehatan | OPEN |
| CR-021 | Urutan prioritas status | Jangan satu urutan yang menghapus informasi; pertahankan penanda relevan | Desain; AI C-07 | Prioritas salah | Tenaga kesehatan | OPEN (AI C-07 `ACCEPT_WITH_LIMITS`) |
| CR-022 | Evaluator semantik output AI | Tolak diagnosis/dosis/kategori | `AI_INTEGRATION.md` | Output berbahaya | Tenaga kesehatan + safety reviewer | OPEN |
| CR-023 | Consent/transparency AI untuk remaja | Jelaskan pemrosesan AI sebelum aktif | `PENDING_DECISIONS.md` §5 | Pelanggaran privasi | Hukum/institusi | OPEN |
| CR-024 | Prompt version & model | Simpan versi; jangan log data sensitif | Stage 6.1 foundation | Auditability | Pemilik program | OPEN |
| CR-025 | Kalibrasi/validasi rule engine | Uji retrospektif sebelum produksi | Skenario sintetis | Klaim berlebihan | Tenaga kesehatan | OPEN |
| CR-026 | Status kehamilan tidak dikumpulkan | Tambah pertanyaan/klarifikasi atau nyatakan batas populasi | S1: hamil trimester pertama/ketiga <110 g/L; kedua <105 g/L | Cutoff <120 salah untuk kehamilan | Tenaga kesehatan + pemilik instrumen | **BLOCKED** |
| CR-027 | Rentang usia tidak dibatasi 12–15 | Validasi usia atau sediakan cutoff per usia | S1: 5–11 <115 g/L | False positive/negative pada <12 | Tenaga kesehatan | **BLOCKED** |
| CR-028 | Satuan/rentang Hb | Wajib konversi g/dL ×10; tolak nilai tidak wajar sesuai manual alat, bukan rentang universal | S1/S2 memakai g/L; Q19 g/dL; AI B-04 | Unit error (120 g/dL) | Tenaga kesehatan + engineering | **BLOCKED** |
| CR-029 | Kategori `hb_test_recommended` untuk Hb rendah | Redefinisi atau kategori evaluasi klinis | Kategori usulan developer | Saran tes ulang saat Hb sudah rendah | Tenaga kesehatan | **BLOCKED** |
| CR-030 | Pedoman TTD Indonesia | Jangan tampilkan dosis/jadwal sampai teks resmi tersedia | Permenkes 88/2014 belum diakses | Informasi/dosis salah | Tenaga kesehatan + Kemenkes | **BLOCKED** |
| CR-031 | Interpretasi LILA remaja | Gunakan hanya data pengukuran; tanpa cutoff anemia | WHO BMI-for-age tidak memuat LILA remaja | Kesimpulan gizi/anemia salah | Tenaga kesehatan | OPEN |
| CR-032 | Q7 sulit konsentrasi | Jangan jadikan bukti anemia; hanya keluhan | Tidak ada di S3 | Klaster gejala berlebihan | Tenaga kesehatan | OPEN |
| CR-033 | Q15 “lebih banyak/lama” | Jangan label HMB/menoragia; rujuk untuk asesmen bila perlu | S5: HMB berbasis kualitas hidup | Diagnosis subjektif | Tenaga kesehatan | OPEN |
| CR-034 | Protokol rujukan Hb <80/red flags | Tetapkan kriteria urgent dan isi rujukan | S1/S2 severity; red flags tidak ada di kuesioner | Keterlambatan/rujukan berlebih | Tenaga kesehatan | **BLOCKED** |

## Status Ringkas (istilah register; snapshot historis)
- **BLOCKED:** CR-014, CR-026, CR-027, CR-028, CR-029, CR-030, CR-034.
- **NEEDS_REVIEW:** CR-004, CR-005, CR-011.
- **OPEN:** sisanya (termasuk CR-001 yang kodenya sudah selaras tetapi belum
  ada persetujuan tertulis).

Status CR di atas adalah status administratif lama; tidak ada CR yang otomatis
menjadi `CLINICIAN_APPROVED` karena rekomendasi AI. Untuk status kanonik per
keputusan (termasuk `REJECTED`/`DEFERRED`) dan seluruh status klinis, gunakan
`CLINICAL_REVIEW_LOG.md`. Register ini tidak boleh menghapus riwayat penolakan
atau penundaan.

Tidak ada item di atas yang dianggap disetujui sampai ada bukti persetujuan
tertulis dari tenaga kesehatan/pemilik program.
