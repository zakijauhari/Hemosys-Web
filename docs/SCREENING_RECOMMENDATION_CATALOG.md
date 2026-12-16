# HEMOSYS — Screening Recommendation Catalog

**Versi:** 1.3-draft (Stage 6.3.3 — safety and contract hardening)  
**Status:** katalog tema rekomendasi non-diagnostik; teks final tetap harus
ditinjau tenaga kesehatan. Tidak ada diagnosis, obat, dosis, jadwal TTD,
tes Hb otomatis, atau triage kegawatdaruratan.

**Stage 6.3.1:** katalog diselaraskan dengan model keluaran worksheet §14:
`scope_status`, `data_status`, `screening_summary`, `hb_assessment`,
`pregnancy_status`, `findings`, `consistency_warnings`, dan `follow_up`. Seluruh
34 status klinis tetap `PENDING_CLINICAL_REVIEW`; tidak ada item `APPROVED`.

**Stage 6.3.3:** `out_of_scope` memakai `follow_up=not_applicable` dan tidak
mendapat item katalog. `data_status=insufficient` tidak lagi menghapus
follow-up yang dipicu Hb valid atau temuan kuesioner; kelengkapan data tidak
boleh menurunkan Hb valid menjadi normal. Semua teks katalog tetap
`IMPLEMENTATION_LIMITED` dan `PENDING_CLINICAL_REVIEW`.

## 1. Prinsip

- Rekomendasi dipilih rule engine berdasarkan rule/finding.
- LLM hanya menyampaikan teks yang disetujui; tidak mengarang isi.
- Rekomendasi tidak menetapkan diagnosis atau penyebab anemia.
- Tidak ada anjuran tes Hb universal/otomatis.
- Tidak ada klasifikasi `urgent`/`emergency` tanpa protokol yang disahkan.
- Dosis/jadwal TTD tidak ditampilkan; hanya edukasi program dan arahan petugas.

## 2. Pemetaan Follow-up

| `follow_up` | Pemicu | Tema |
|---|---|---|
| `general_education` | Tidak ada pemicu konsultasi | Edukasi umum, batas skrining, akses layanan. |
| `discuss_with_health_worker` | Q4–Q6 `Sering`, Q15 `Ya`, atau Hb below reference | Diskusi keluhan/hasil dengan tenaga kesehatan; bukan diagnosis/urgensi. |
| `clinical_assessment_recommended` | Hb severe <80 g/L | Asesmen klinis untuk anemia berat; bukan gawat darurat otomatis. |
| `not_applicable` | `out_of_scope` | Tidak ada rekomendasi klinis; pesan administratif saja. |

`out_of_scope` memakai `not_applicable`. `data_status=insufficient` tidak
menghapus follow-up Hb atau temuan yang valid, tetapi tidak menciptakan follow-up
tanpa pemicu. Hb `not_available`/`invalid`/`unverified` tidak boleh dianggap
normal dan tidak memunculkan tes ulang otomatis.

## 3. Katalog

| ID | Kategori | Pemicu | Tema teks (belum final) | Sumber | Status |
|---|---|---|---|---|---|
| REC-GEN-001 | Edukasi umum | Semua in-scope dengan data cukup | Skrining awal, bukan diagnosis; gejala tidak spesifik; hasil tidak menyingkirkan anemia | S3; S9 | IMPLEMENTATION_LIMITED |
| REC-GEN-002 | Kelengkapan data | `data_status=insufficient` | Jelaskan data wajib yang belum lengkap dan mengapa belum dapat disimpulkan | Instrumen | IMPLEMENTATION_LIMITED |
| REC-GEN-003 | Cakupan | `scope_status=out_of_scope` | Pesan administratif di luar cakupan; tanpa hasil klinis | S9; S10 | IMPLEMENTATION_LIMITED |
| REC-DIET-001 | Edukasi gizi | R-DIET-001/002/004 | Makan beragam, makanan kaya besi, sumber vitamin C, jeda teh/kopi dari waktu makan | S3 | IMPLEMENTATION_LIMITED |
| REC-DIET-002 | Edukasi gizi | R-DIET-003 | Makan teratur; hindari pembatasan berlebihan; konsultasi bila perlu | S3 | IMPLEMENTATION_LIMITED |
| REC-TTD-001 | Edukasi program TTD | R-TTD-001/002 | Informasi program pencegahan dan akses petugas; tanpa angka dosis/jadwal | S9; S10 | IMPLEMENTATION_LIMITED |
| REC-TTD-002 | Klarifikasi TTD | R-TTD-003 | Klarifikasi riwayat TTD; jangan menuduh atau menimpa jawaban | Instrumen | IMPLEMENTATION_LIMITED |
| REC-HB-001 | Informasi Hb | Hb tidak tersedia | Informasi umum tentang akses pemeriksaan program; bukan anjuran tes personal | S9; S10 | IMPLEMENTATION_LIMITED |
| REC-HB-002 | Status Hb | Hb invalid/unverified/historis | Tampilkan batas hasil; jangan anggap normal; jangan jadwalkan tes ulang | S1; S9; S12 | IMPLEMENTATION_LIMITED |
| REC-CARE-001 | Diskusi | R-FUP-001 (Q4–Q6) | Bicarakan keluhan bila berlanjut/mengganggu; tanpa diagnosis | S3 | IMPLEMENTATION_LIMITED |
| REC-CARE-002 | Diskusi | R-FUP-001 (Q15) | Diskusikan perdarahan yang dirasa lebih banyak/lama; jangan sebut HMB/menoragia | S3; S14; S15 | IMPLEMENTATION_LIMITED |
| REC-CARE-003 | Diskusi | R-FUP-001 (Hb below) | Diskusikan hasil Hb di bawah referensi; tanpa tes ulang otomatis | S1; S9 | IMPLEMENTATION_LIMITED |
| REC-CARE-004 | Asesmen klinis | R-FUP-002 (Hb <80) | Anjuran asesmen tenaga kesehatan; bukan instruksi gawat darurat | S1; S9 | IMPLEMENTATION_LIMITED |

Legacy `REC-URG-001`, `REC-URG-002`, `test_hb`, dan
`hb_test_recommended` tidak dipakai dalam baseline. `REC-HB-001` di sini adalah
informasi akses umum, bukan tes otomatis yang pernah ditolak C-04.

## 4. Larangan

- Tidak menetapkan diagnosis, skor, atau kategori risiko.
- Tidak menyatakan responden sehat/tidak anemia.
- Tidak menampilkan dosis/jadwal TTD atau mengubah regimen.
- Tidak memberi label HMB/menoragia dari Q15.
- Tidak menjadwalkan tes Hb ulang otomatis.
- Tidak memberi klasifikasi urgent/emergency dari Hb atau gejala.
- Tidak menampilkan rekomendasi untuk responden `out_of_scope`.
- Tidak mengarang rujukan, layanan, atau kontak darurat.

## 5. Status

Semua teks final wajib ditinjau tenaga kesehatan. `IMPLEMENTATION_LIMITED` berarti
tema boleh direncanakan dengan batas di atas, bukan persetujuan klinis. Tidak ada
item katalog yang `APPROVED`; AI tidak menggantikan review manusia.
