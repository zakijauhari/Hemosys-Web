# HEMOSYS — Clinical Review Log

**Versi:** 1.3 (Stage 6.3.1 — AI-proposed implementation baseline)  
**Tanggal:** 16 Desember 2026  
**Status:** memuat log telaah AI historis dan disposition final Stage 6.3.1 untuk 34 ID; belum ada keputusan atau persetujuan tenaga kesehatan.  
**Dasar:** `CLINICAL_DECISION_WORKSHEET.md` (34 keputusan) dan
`CLINICAL_REVIEW_REGISTER.md`.

**Stage 6.3.1:** disposition AI final ada di §8 dan worksheet §14.2. Log §7
adalah riwayat telaah Stage 6.2.5 dan tidak dihapus. Semua 34 status klinis tetap
`PENDING_CLINICAL_REVIEW`; tidak ada persetujuan manusia.

## 1. Cara Menggunakan

1. Isi kolom keputusan hanya setelah review bersama tenaga kesehatan.
2. `APPROVED` hanya boleh diisi bila ada persetujuan nyata dan terdokumentasi
   (nama/jabatan reviewer, tanggal, dan referensi dokumen).
3. `REJECTED` dan `DEFERRED` **tidak boleh dihapus**; alasan, penanggung
   jawab, dan tanggal review ulang harus dicatat.
4. Bila review diulang, tambahkan baris riwayat baru; jangan menimpa baris lama.
5. Nama reviewer hanya diisi bila reviewer/instansi menyetujui pencatatan.
6. Tanggal memakai format `YYYY-MM-DD`.
7. Status pada kolom terakhir adalah status awal; ubah hanya setelah review.

**Peringatan:** `APPROVED` pada kosakata historis §2 hanya boleh mencerminkan persetujuan manusia yang terdokumentasi dan tidak digunakan sebagai status rekomendasi AI. Log AI §7 adalah historis; disposition final Stage 6.3.1 ada di §8. Saat ini seluruh 34 status klinis `PENDING_CLINICAL_REVIEW`.

## 2. Status yang Tersedia

| Status | Arti |
|---|---|
| `OPEN` | Sudah diidentifikasi; arah/pemilik keputusan belum ditetapkan. |
| `NEEDS_CLINICAL_REVIEW` | Memerlukan penilaian tenaga kesehatan. |
| `EVIDENCE_INSUFFICIENT` | Evidence belum cukup untuk memutuskan. |
| `READY_FOR_APPROVAL` | Bahan siap; belum disetujui. |
| `APPROVED` | Hanya dengan persetujuan nyata dan terdokumentasi. |
| `REJECTED` | Ditolak; alasan dan riwayat disimpan. |
| `DEFERRED` | Ditunda; alasan dan jadwal review ulang dicatat. |

**Tiga lintasan status:** kosakata §2 adalah status administratif lama; status
telaah AI ada di §7 (`ACCEPT_WITH_LIMITS`/`REVISE`/`REJECT`/`DEFER`); status
tenaga kesehatan di §7 (`PENDING_CLINICAL_REVIEW`/`CLINICIAN_*`). Hanya lintasan
tenaga kesehatan yang dapat menghasilkan persetujuan. Saat ini seluruh 34 ID
`PENDING_CLINICAL_REVIEW`.

## 3. Log Keputusan (status awal/historis)

Status pada kolom terakhir adalah status awal untuk diisi saat review manusia;
bukan disposition AI Stage 6.3.1. Disposition final ada di §8.

| ID | Pertanyaan/Permasalahan | Evidence | Alternatif | Keputusan tenaga kesehatan | Alasan/catatan klinis | Reviewer (nama/jabatan) | Tanggal review | Referensi dokumen pendukung | Status keputusan |
|---|---|---|---|---|---|---|---|---|---|
| A-01 | Apakah HEMOSYS hanya menerima usia 12–15 tahun? | S1: cutoff 12–14 dan 15–65 nonpregnant; target program remaja putri | (a) Batasi 12–15; (b) izinkan usia lain dengan cutoff berbeda; (c) tolak di luar rentang | _Belum diisi_ | _Belum diisi_ | _Belum diisi_ | _Belum diisi_ | Worksheet §3 (A-01); CR-027; `CLINICAL_EVIDENCE_BASE.md` | NEEDS_CLINICAL_REVIEW |
| A-02 | Bagaimana menangani responden di luar 12–15? | S1: 5–11 tahun <115 g/L; 15–65 nonpregnant <120 g/L | (a) Tolak dengan pesan; (b) tandai `insufficient_data`/di luar cakupan; (c) alihkan ke jalur usia lain | _Belum diisi_ | _Belum diisi_ | _Belum diisi_ | _Belum diisi_ | Worksheet §3 (A-02); CR-027; `CLINICAL_EVIDENCE_BASE.md` | NEEDS_CLINICAL_REVIEW |
| A-03 | Kapan cutoff nonpregnant boleh dipakai? | S1 memisahkan nonpregnant dan kehamilan | (a) Hanya bila status kehamilan jelas; (b) asumsi nonpregnant + disclaimer; (c) tunda hasil Hb | _Belum diisi_ | _Belum diisi_ | _Belum diisi_ | _Belum diisi_ | Worksheet §3 (A-03); CR-026, CR-004; `CLINICAL_EVIDENCE_BASE.md` | NEEDS_CLINICAL_REVIEW |
| A-04 | Perlu klarifikasi kehamilan atau pembatasan populasi? | Kehamilan tidak ditanyakan; S1 memakai trimester pertama/ketiga <110, kedua <105 g/L | (a) Tambah pertanyaan (harus lewat pemilik instrumen); (b) klarifikasi di luar kuesioner; (c) batasi populasi | _Belum diisi_ | _Belum diisi_ | _Belum diisi_ | _Belum diisi_ | Worksheet §3 (A-04); CR-026; `CLINICAL_EVIDENCE_BASE.md` | NEEDS_CLINICAL_REVIEW |
| B-01 | Konversi g/dL ke g/L | Q19 memakai g/dL; S1/S2 memakai g/L | (a) `g/dL × 10`; (b) bandingkan dengan 12.0 g/dL; (c) minta satuan eksplisit | _Belum diisi_ | _Belum diisi_ | _Belum diisi_ | _Belum diisi_ | Worksheet §4 (B-01); CR-028; `CLINICAL_EVIDENCE_BASE.md` | READY_FOR_APPROVAL |
| B-02 | Cutoff Hb berdasarkan WHO 2024 | S1 Tabel 2: 12–14 nonpregnant girls <120; 15–65 nonpregnant women <120; 5–11 <115 | (a) Pakai tabel usia; (b) hanya 12–15; (c) tunda bila usia/kehamilan tidak jelas | _Belum diisi_ | _Belum diisi_ | _Belum diisi_ | _Belum diisi_ | Worksheet §4 (B-02); CR-004, CR-026; `CLINICAL_EVIDENCE_BASE.md` | READY_FOR_APPROVAL |
| B-03 | Klasifikasi severity | S1 Tabel 3 dan S2 Tabel 1: 110–119/80–109/<80 g/L untuk 12–14 girls dan nonpregnant 15–65 | (a) Tampilkan mild/moderate/severe; (b) hanya “di bawah cutoff”; (c) severity tanpa label urgensi | _Belum diisi_ | _Belum diisi_ | _Belum diisi_ | _Belum diisi_ | Worksheet §4 (B-03); CR-005; `CLINICAL_EVIDENCE_BASE.md` | READY_FOR_APPROVAL |
| B-04 | Format dan rentang nilai Hb | Validasi saat ini hanya positif dan ≤10000; tidak ada batas biologis | (a) Tetapkan rentang wajar (mis. 1–25 g/dL); (b) tolak nilai di luar rentang; (c) minta konfirmasi | _Belum diisi_ | _Belum diisi_ | _Belum diisi_ | _Belum diisi_ | Worksheet §4 (B-04); CR-028; `CLINICAL_EVIDENCE_BASE.md` | NEEDS_CLINICAL_REVIEW |
| B-05 | Hb kosong/invalid bukan normal | S3: anemia dinilai dari Hb; tidak ada Hb berarti tidak dapat dinilai | (a) `hb_not_available`/`hb_invalid`; (b) `insufficient_data`; (c) tolak submit | _Belum diisi_ | _Belum diisi_ | _Belum diisi_ | _Belum diisi_ | Worksheet §4 (B-05); CR-019; `CLINICAL_EVIDENCE_BASE.md` | READY_FOR_APPROVAL |
| B-06 | Tindakan untuk Hb kosong/invalid | Tidak ada pedoman khusus; S6 hanya saran cek berkala | (a) Anjuran tes; (b) edukasi; (c) konsultasi bila ada faktor risiko | _Belum diisi_ | _Belum diisi_ | _Belum diisi_ | _Belum diisi_ | Worksheet §4 (B-06); CR-012, CR-019; `CLINICAL_EVIDENCE_BASE.md` | NEEDS_CLINICAL_REVIEW |
| B-07 | Batas waktu Hb dianggap relevan | Tidak ada definisi resmi; S6 menyebut 6–12 bulan sebagai saran program | (a) 6 bulan; (b) 12 bulan; (c) tandai historis tanpa batas; (d) minta tanggal | _Belum diisi_ | _Belum diisi_ | _Belum diisi_ | _Belum diisi_ | Worksheet §4 (B-07); CR-007; `CLINICAL_EVIDENCE_BASE.md` | EVIDENCE_INSUFFICIENT |
| C-01 | Definisi dan pemicu `insufficient_data` | Tidak ada pedoman; aturan validasi instrumen | (a) Q wajib kosong/invalid/kontradiktif; (b) hanya Hb invalid; (c) kombinasikan dengan warning | _Belum diisi_ | _Belum diisi_ | _Belum diisi_ | _Belum diisi_ | Worksheet §5 (C-01); CR-019, CR-003; `CLINICAL_EVIDENCE_BASE.md` | NEEDS_CLINICAL_REVIEW |
| C-02 | Definisi dan pemicu `no_specific_findings` | Tidak ada pedoman; hanya logika | (a) Data lengkap tanpa temuan; (b) sertakan edukasi umum; (c) hapus kategori | _Belum diisi_ | _Belum diisi_ | _Belum diisi_ | _Belum diisi_ | Worksheet §5 (C-02); CR-003; `CLINICAL_EVIDENCE_BASE.md` | NEEDS_CLINICAL_REVIEW |
| C-03 | Definisi dan pemicu `needs_attention` | S3 mendukung gejala/faktor sebagai asosiasi | (a) Satu faktor; (b) beberapa faktor; (c) hanya keluhan | _Belum diisi_ | _Belum diisi_ | _Belum diisi_ | _Belum diisi_ | Worksheet §5 (C-03); CR-003; `CLINICAL_EVIDENCE_BASE.md` | NEEDS_CLINICAL_REVIEW |
| C-04 | `hb_test_recommended` bila belum ada Hb | S6 menyarankan cek Hb 6–12 bulan; bukan pedoman | (a) Anjuran tes bila ada risiko; (b) edukasi saja; (c) tes universal | _Belum diisi_ | _Belum diisi_ | _Belum diisi_ | _Belum diisi_ | Worksheet §5 (C-04); CR-012; `CLINICAL_EVIDENCE_BASE.md` | NEEDS_CLINICAL_REVIEW |
| C-05 | `hb_test_recommended` bila Hb sudah rendah | Tidak ada dasar untuk “tes ulang” saat Hb <120 | (a) Pisahkan kategori evaluasi klinis; (b) gunakan `needs_attention`; (c) hapus status ini untuk Hb rendah | _Belum diisi_ | _Belum diisi_ | _Belum diisi_ | _Belum diisi_ | Worksheet §5 (C-05); CR-029; `CLINICAL_EVIDENCE_BASE.md` | NEEDS_CLINICAL_REVIEW |
| C-06 | Definisi dan pemicu `urgent_evaluation` | S1/S2 mendukung severe <80; bukan protokol kegawatan | (a) Hanya Hb <80; (b) Hb <80 + red flags; (c) hanya setelah asesmen klinis | _Belum diisi_ | _Belum diisi_ | _Belum diisi_ | _Belum diisi_ | Worksheet §5 (C-06); CR-011, CR-034; `CLINICAL_EVIDENCE_BASE.md` | NEEDS_CLINICAL_REVIEW |
| C-07 | Urutan prioritas status | Desain; belum ada validasi | (a) urgent > hb_test > attention > no_specific > insufficient; (b) prioritas berbeda | _Belum diisi_ | _Belum diisi_ | _Belum diisi_ | _Belum diisi_ | Worksheet §5 (C-07); CR-021; `CLINICAL_EVIDENCE_BASE.md` | NEEDS_CLINICAL_REVIEW |
| D-01 | Kapan menyarankan pemeriksaan Hb | S6 hanya rilis program; tidak ada pedoman skrining universal | (a) Faktor risiko; (b) semua responden; (c) hanya jika Hb tidak ada | _Belum diisi_ | _Belum diisi_ | _Belum diisi_ | _Belum diisi_ | Worksheet §6 (D-01); CR-012; `CLINICAL_EVIDENCE_BASE.md` | EVIDENCE_INSUFFICIENT |
| D-02 | Kapan menyarankan konsultasi tenaga kesehatan | S3 menyarankan bicara dengan tenaga kesehatan bila gejala; S5 untuk HMB | (a) Keluhan mengganggu; (b) faktor risiko; (c) Hb rendah | _Belum diisi_ | _Belum diisi_ | _Belum diisi_ | _Belum diisi_ | Worksheet §6 (D-02); CR-003, CR-015; `CLINICAL_EVIDENCE_BASE.md` | NEEDS_CLINICAL_REVIEW |
| D-03 | Arti Hb <80 g/L | S1/S2: severe anemia | (a) Tandai severe; (b) tambahkan instruksi evaluasi; (c) keduanya | _Belum diisi_ | _Belum diisi_ | _Belum diisi_ | _Belum diisi_ | Worksheet §6 (D-03); CR-005; `CLINICAL_EVIDENCE_BASE.md` | READY_FOR_APPROVAL |
| D-04 | Membedakan evaluasi klinis segera dan gawat darurat | Tidak ada red flags di kuesioner; S1/S2 bukan protokol kegawatan | (a) Evaluasi klinis segera; (b) gawat darurat hanya dengan red flags; (c) rujuk semua Hb <80 | _Belum diisi_ | _Belum diisi_ | _Belum diisi_ | _Belum diisi_ | Worksheet §6 (D-04); CR-011, CR-034, CR-010; `CLINICAL_EVIDENCE_BASE.md` | NEEDS_CLINICAL_REVIEW |
| D-05 | Informasi untuk responden dan orang tua/wali | S3 edukasi umum; belum ada naskah disetujui | (a) Ringkasan temuan; (b) ajakan konsultasi; (c) batas privasi/consent | _Belum diisi_ | _Belum diisi_ | _Belum diisi_ | _Belum diisi_ | Worksheet §6 (D-05); CR-015, CR-016, CR-023; `CLINICAL_EVIDENCE_BASE.md` | NEEDS_CLINICAL_REVIEW |
| E-01 | Pedoman resmi Indonesia yang berlaku | S8 metadata/status “Berlaku” terverifikasi, isi teknis belum; S9 memuat program TTD | (a) Dapatkan isi Permenkes 88/2014; (b) pedoman Kemenkes terbaru; (c) tunda fitur TTD | _Belum diisi_ | _Belum diisi_ | _Belum diisi_ | _Belum diisi_ | Worksheet §7 (E-01); CR-013, CR-014, CR-030; `CLINICAL_EVIDENCE_BASE.md` | EVIDENCE_INSUFFICIENT |
| E-02 | Kelompok sasaran TTD | S6/S7: siswi SMP/SMA; bukan pedoman klinis | (a) Semua remaja putri; (b) hanya yang anemia; (c) sesuai program sekolah | _Belum diisi_ | _Belum diisi_ | _Belum diisi_ | _Belum diisi_ | Worksheet §7 (E-02); CR-013, CR-030; `CLINICAL_EVIDENCE_BASE.md` | NEEDS_CLINICAL_REVIEW |
| E-03 | Dosis dan jadwal TTD | S9/S10 memuat regimen pencegahan program; dosis terapi individual belum terverifikasi | (a) Tampilkan hanya regimen pencegahan program; (b) jangan tampilkan dosis terapi; (c) arahkan ke petugas | _Belum diisi_ | _Belum diisi_ | _Belum diisi_ | _Belum diisi_ | Worksheet §7 (E-03); CR-014, CR-030; `CLINICAL_EVIDENCE_BASE.md` | EVIDENCE_INSUFFICIENT |
| E-04 | Edukasi kepatuhan TTD | Q17 hanya laporan kepatuhan; tidak ada validasi | (a) Edukasi umum; (b) pengingat; (c) klarifikasi inkonsistensi | _Belum diisi_ | _Belum diisi_ | _Belum diisi_ | _Belum diisi_ | Worksheet §7 (E-04); CR-013; `CLINICAL_EVIDENCE_BASE.md` | NEEDS_CLINICAL_REVIEW |
| E-05 | Batas rekomendasi TTD oleh aplikasi | Tidak ada katalog TTD approved | (a) Hanya edukasi; (b) edukasi + arahkan petugas; (c) tanpa TTD | _Belum diisi_ | _Belum diisi_ | _Belum diisi_ | _Belum diisi_ | Worksheet §7 (E-05); CR-015; `CLINICAL_EVIDENCE_BASE.md` | NEEDS_CLINICAL_REVIEW |
| F-01 | Q7 sulit berkonsentrasi | Tidak disebut sebagai gejala anemia di S3 | (a) Bukan temuan anemia; (b) keluhan umum; (c) keluarkan dari klaster | _Belum diisi_ | _Belum diisi_ | _Belum diisi_ | _Belum diisi_ | Worksheet §8 (F-01); CR-002, CR-032; `CLINICAL_EVIDENCE_BASE.md` | EVIDENCE_INSUFFICIENT |
| F-02 | Q14 menstruasi tidak teratur | S3: perdarahan menstruasi dapat menyebabkan anemia; keteraturan tidak sama dengan jumlah darah | (a) Konteks saja; (b) faktor risiko; (c) perlu klarifikasi | _Belum diisi_ | _Belum diisi_ | _Belum diisi_ | _Belum diisi_ | Worksheet §8 (F-02); CR-002; `CLINICAL_EVIDENCE_BASE.md` | NEEDS_CLINICAL_REVIEW |
| F-03 | Q15 darah lebih banyak/lama | S5: HMB berbasis gangguan kualitas hidup; Q15 bukan definisi HMB | (a) Laporan saja; (b) alasan asesmen; (c) label menoragia (jangan) | _Belum diisi_ | _Belum diisi_ | _Belum diisi_ | _Belum diisi_ | Worksheet §8 (F-03); CR-009, CR-033; `CLINICAL_EVIDENCE_BASE.md` | NEEDS_CLINICAL_REVIEW |
| F-04 | Ambang frekuensi Q8–Q13 | S3 mendukung arah gizi; tidak ada ambang tervalidasi | (a) Gunakan “jarang/1–2 kali”; (b) hanya deskriptif; (c) tanpa ambang | _Belum diisi_ | _Belum diisi_ | _Belum diisi_ | _Belum diisi_ | Worksheet §8 (F-04); CR-002; `CLINICAL_EVIDENCE_BASE.md` | EVIDENCE_INSUFFICIENT |
| F-05 | Q20 LILA dan antropometri | S4 BMI-for-age; LILA remaja tanpa cutoff terverifikasi | (a) Hanya BMI-for-age; (b) LILA data mentah; (c) keduanya dengan label | _Belum diisi_ | _Belum diisi_ | _Belum diisi_ | _Belum diisi_ | Worksheet §8 (F-05); CR-018, CR-031; `CLINICAL_EVIDENCE_BASE.md` | NEEDS_CLINICAL_REVIEW |
| F-06 | Klaster gejala yang saling berkaitan | S3 gejala tumpang tindih; tidak ada bukti independen | (a) Satu klaster; (b) hitung terpisah (jangan); (c) hanya konteks | _Belum diisi_ | _Belum diisi_ | _Belum diisi_ | _Belum diisi_ | Worksheet §8 (F-06); CR-002, CR-032; `CLINICAL_EVIDENCE_BASE.md` | NEEDS_CLINICAL_REVIEW |

## 4. Ringkasan Blocker Stage 6.3 (snapshot historis 6.2.5)

| Blocker | ID | Status saat ini |
|---|---|---|
| Populasi/usia | A-01, A-02 | NEEDS_CLINICAL_REVIEW |
| Kehamilan/cakupan nonpregnant | A-03, A-04 | NEEDS_CLINICAL_REVIEW |
| Konversi/rentang Hb | B-01, B-04 | READY_FOR_APPROVAL / NEEDS_CLINICAL_REVIEW |
| Batas waktu Hb | B-07 | EVIDENCE_INSUFFICIENT |
| Kategori/prioritas status | C-01–C-07 | NEEDS_CLINICAL_REVIEW |
| Hb rendah tetapi disarankan tes ulang | C-05 | NEEDS_CLINICAL_REVIEW |
| Rujukan/urgent/red flags | D-01–D-05 | NEEDS_CLINICAL_REVIEW / EVIDENCE_INSUFFICIENT |
| TTD | E-01–E-05 | EVIDENCE_INSUFFICIENT / NEEDS_CLINICAL_REVIEW |
| Interpretasi pertanyaan | F-01–F-06 | NEEDS_CLINICAL_REVIEW / EVIDENCE_INSUFFICIENT |
| Persetujuan tertulis | semua | 0 APPROVED |

Snapshot 6.2.5: Stage 6.3 **BLOCKED** sampai keputusan prasyarat memiliki
evidence dan persetujuan tertulis. Stage 6.3.1 §8 menggantikan status
perencanaan ini; persetujuan klinis tetap belum ada.

## 5. Riwayat Perubahan

Tambahkan baris baru untuk setiap review; jangan menghapus riwayat lama.

| Tanggal | ID | Perubahan/status | Reviewer | Referensi |
|---|---|---|---|---|
| _Belum ada_ | — | — | — | — |

## 6. Catatan Persetujuan

- `APPROVED` tanpa dokumen persetujuan **tidak sah**.
- `REJECTED`/`DEFERRED` tetap tersimpan sebagai bagian audit.
- Perubahan cutoff, kategori, scoring, pertanyaan, atau rekomendasi tidak
  boleh dilakukan hanya melalui log ini; perubahan harus lewat dokumen
  keputusan dan review terpisah.


---

## 7. Log Telaah AI Stage 6.2.5 — 16 Desember 2026 (historis)

**Jenis review:** telaah AI berbasis sumber primer/otoritatif yang dapat diakses.  
**Reviewer manusia:** tidak dicatat karena tidak ada nama/jabatan tenaga kesehatan yang diberikan.  
**Persetujuan klinis:** tidak ada. Kolom keputusan tenaga kesehatan, reviewer dan tanggal review klinis tetap kosong.  
**Tanggal di kolom pertama adalah tanggal telaah AI, bukan tanggal konsultasi klinis.**

Status telaah AI: `ACCEPT_WITH_LIMITS`, `REVISE`, `REJECT`, `DEFER`.  
Status tenaga kesehatan: `PENDING_CLINICAL_REVIEW`, `CLINICIAN_APPROVED`, `CLINICIAN_REVISED`, `CLINICIAN_REJECTED`, `CLINICIAN_DEFERRED`. Status kedua tidak boleh diturunkan dari status telaah AI. Regimen pencegahan program TTD hanya konteks edukasi, bukan dosis terapi atau rekomendasi individual.

| Tanggal telaah AI | ID | Rekomendasi telaah AI final | Alasan ringkas | Referensi evidence base | Perbandingan dengan telaah AI sebelumnya | Hal yang masih memerlukan keputusan klinis/pemilik program | Keputusan tenaga kesehatan | Reviewer klinis | Tanggal review klinis | Status tenaga kesehatan |
|---|---|---|---|---|---|---|---|---|---|---|
| 2026-12-16 | A-01 | `ACCEPT_WITH_LIMITS` | Batas 12–15 adalah cakupan produk, bukan ambang biologis WHO. Pedoman Indonesia menargetkan skrining remaja putri usia 12 dan 15 serta kelas 7/10; itu konteks program, bukan pembatas biologis. | S1; S9; S10 | Sebelumnya ACCEPT_WITH_LIMITS — dipertahankan. | Kebijakan cakupan produk dan tata kelola pengguna di luar usia. | _Belum ada_ | _Belum ada_ | _Belum ada_ | `PENDING_CLINICAL_REVIEW` |
| 2026-12-16 | A-02 | `REVISE` | Responden di luar cakupan harus diberi status administratif `OUT_OF_SCOPE`/pesan di luar cakupan, bukan `insufficient_data` yang menyiratkan data kurang. | S1; S9; S10 | Sebelumnya REVISE — dipertahankan. | Perlu pemilik produk menetapkan perilaku UX dan akses. | _Belum ada_ | _Belum ada_ | _Belum ada_ | `PENDING_CLINICAL_REVIEW` |
| 2026-12-16 | A-03 | `ACCEPT_WITH_LIMITS` | Cutoff WHO untuk perempuan nonpregnant 12–14 dan 15–65 adalah <120 g/L; kehamilan memakai cutoff trimester berbeda. Terapkan cutoff nonpregnant hanya pada kelompok yang kelayakannya memang telah ditetapkan secara sah; jangan mengasumsikan status responden. | S1; S10 | Sebelumnya ACCEPT_WITH_LIMITS — dipertahankan. | Bagaimana menangani kemungkinan kehamilan pada responden minor tanpa pengumpulan data sensitif tambahan. | _Belum ada_ | _Belum ada_ | _Belum ada_ | `PENDING_CLINICAL_REVIEW` |
| 2026-12-16 | A-04 | `REVISE` | Jangan menambah pertanyaan kehamilan ke SIRANI tanpa persetujuan pemilik instrumen. Pilihan kebijakan populasi, privasi, jalur konsultasi dan pembatasan interpretasi harus diputuskan sebelum penggunaan cutoff nonpregnant. | S1; S10; S13 | Sebelumnya REVISE — dipertahankan. | Keputusan pemilik instrumen, petugas perlindungan anak, dan tenaga kesehatan. | _Belum ada_ | _Belum ada_ | _Belum ada_ | `PENDING_CLINICAL_REVIEW` |
| 2026-12-16 | B-01 | `ACCEPT_WITH_LIMITS` | Konversi satuan matematis benar: g/dL × 10 = g/L; 12,0 g/dL setara 120 g/L. Validasi harus memastikan satuan sumber eksplisit dan konversi dilakukan tepat satu kali. | S1; S9 | Sebelumnya ACCEPT_WITH_LIMITS — dipertahankan. | Format sumber data, presisi desimal, dan pembulatan. | _Belum ada_ | _Belum ada_ | _Belum ada_ | `PENDING_CLINICAL_REVIEW` |
| 2026-12-16 | B-02 | `ACCEPT_WITH_LIMITS` | WHO 2024 menetapkan <120 g/L untuk perempuan nonpregnant usia 12–14 dan perempuan 15–65; ambang kehamilan berbeda (<110 trimester 1/3; <105 trimester 2). | S1; S9 | Sebelumnya ACCEPT_WITH_LIMITS — dipertahankan; penyesuaian elevasi/merokok dan metode sampel ditambahkan. | Data tempat tinggal/elevasi, pajanan rokok, status kehamilan, sumber sampel dan alat. | _Belum ada_ | _Belum ada_ | _Belum ada_ | `PENDING_CLINICAL_REVIEW` |
| 2026-12-16 | B-03 | `ACCEPT_WITH_LIMITS` | WHO 2024 Table 3 menetapkan ringan 110–119, sedang 80–109, berat <80 g/L untuk perempuan 12–14 nonpregnant dan perempuan 15–65 nonpregnant; sejalan dengan Juknis Kemenkes 2023 pada angka g/dL. | S1; S9 | Sebelumnya ACCEPT_WITH_LIMITS — dipertahankan. | Wording aman, konteks klinis, metode pemeriksaan dan penyesuaian WHO. | _Belum ada_ | _Belum ada_ | _Belum ada_ | `PENDING_CLINICAL_REVIEW` |
| 2026-12-16 | B-04 | `REVISE` | Pisahkan validasi format/tipe angka, satuan yang diizinkan, rentang ukur alat yang tercantum pada manual, dan plausibilitas untuk meminta verifikasi. Tidak ada rentang universal lintas alat yang dapat ditetapkan dari sumber ini. | S1; S9; S12 | Sebelumnya REVISE — dipertahankan; WHO measurement guidance memperjelas kapiler/vena dan kendali mutu. | Manual alat, metode, satuan, aturan data entry dan prosedur konfirmasi. | _Belum ada_ | _Belum ada_ | _Belum ada_ | `PENDING_CLINICAL_REVIEW` |
| 2026-12-16 | B-05 | `ACCEPT_WITH_LIMITS` | Hb kosong, tidak diketahui, kedaluwarsa secara administratif, atau invalid tidak boleh ditafsirkan normal. Bedakan `not_available`, `invalid`, dan penanda kelengkapan data. | S1; S9 | Sebelumnya ACCEPT_WITH_LIMITS — dipertahankan. | Definisi teknis status data dan perilaku UI. | _Belum ada_ | _Belum ada_ | _Belum ada_ | `PENDING_CLINICAL_REVIEW` |
| 2026-12-16 | B-06 | `REVISE` | Tindak lanjut Hb tidak tersedia/invalid harus mengikuti program pemeriksaan yang berlaku, riwayat dan kondisi responden; jangan membuat aturan tes ulang otomatis untuk semua orang. | S9; S10; S3 | Sebelumnya REVISE — dipertahankan; Juknis program tidak membenarkan tes ulang otomatis. | Kriteria rujukan/konsultasi dan kebijakan program setempat. | _Belum ada_ | _Belum ada_ | _Belum ada_ | `PENDING_CLINICAL_REVIEW` |
| 2026-12-16 | B-07 | `DEFER` | Tidak ditemukan dasar yang menetapkan 12 bulan sebagai masa berlaku klinis universal untuk hasil Hb individual. Simpan tanggal dan metode pemeriksaan serta tampilkan sebagai hasil historis tanpa menyebut masih valid/tidak valid menurut cutoff waktu arbitrer. | S1; S9; S12 | Sebelumnya DEFER — dipertahankan. | Kebijakan klinis untuk penggunaan hasil lama dan bukti longitudinal yang relevan. | _Belum ada_ | _Belum ada_ | _Belum ada_ | `PENDING_CLINICAL_REVIEW` |
| 2026-12-16 | C-01 | `ACCEPT_WITH_LIMITS` | `insufficient_data` dipakai sebagai penanda kualitas/kelengkapan/kontradiksi data yang menghalangi interpretasi tertentu, bukan kategori kesehatan atau sinonim Hb normal/abnormal. | S1; S9 | Sebelumnya ACCEPT_WITH_LIMITS — dipertahankan. | Definisi field wajib dan penanganan konflik jawaban oleh pemilik instrumen. | _Belum ada_ | _Belum ada_ | _Belum ada_ | `PENDING_CLINICAL_REVIEW` |
| 2026-12-16 | C-02 | `REVISE` | Hindari label “bebas anemia”, “normal”, atau “tidak berisiko”. Gunakan kalimat terbatas seperti “tidak ada pemicu spesifik yang teridentifikasi dari jawaban yang tersedia”. | S1; S3; S9 | Sebelumnya REVISE — dipertahankan. | Bahasa akhir yang diuji pemahaman responden dan disetujui klinisi. | _Belum ada_ | _Belum ada_ | _Belum ada_ | `PENDING_CLINICAL_REVIEW` |
| 2026-12-16 | C-03 | `REVISE` | Gejala/faktor nutrisi/menstruasi hanya konteks keluhan dan alasan percakapan atau konsultasi; tidak tervalidasi sebagai prediktor anemia individual dan tidak boleh dijumlahkan menjadi skor arbitrer. | S3; S9; S10; S14 | Sebelumnya REVISE — dipertahankan. | Perlu validasi instrumen dan penilaian tenaga kesehatan. | _Belum ada_ | _Belum ada_ | _Belum ada_ | `PENDING_CLINICAL_REVIEW` |
| 2026-12-16 | C-04 | `REJECT` | Menolak anjuran tes Hb universal/otomatis semata-mata karena tidak ada Hb dalam 12 bulan terakhir. Kemenkes memiliki jalur skrining program untuk kelompok tertentu, tetapi itu bukan bukti masa berlaku 12 bulan atau kewajiban tes ulang semua responden HEMOSYS. | S9; S10 | Sebelumnya REJECT — dipertahankan; Juknis skrining program tidak menetapkan masa berlaku Hb universal. | Program daerah, riwayat skrining dan kriteria klinis individual. | _Belum ada_ | _Belum ada_ | _Belum ada_ | `PENDING_CLINICAL_REVIEW` |
| 2026-12-16 | C-05 | `ACCEPT_WITH_LIMITS` | Jika Hb sudah di bawah cutoff, jangan keluarkan `hb_test_recommended` sebagai tindakan utama. Pisahkan temuan Hb rendah dari tindakan tindak lanjut klinis; pemeriksaan konfirmasi dapat diputuskan tenaga kesehatan. | S1; S9; S12 | Sebelumnya ACCEPT_WITH_LIMITS — dipertahankan. | Nama status dan alur tindak lanjut harus disetujui klinisi. | _Belum ada_ | _Belum ada_ | _Belum ada_ | `PENDING_CLINICAL_REVIEW` |
| 2026-12-16 | C-06 | `ACCEPT_WITH_LIMITS` | Hb <80 g/L adalah kategori anemia berat menurut WHO untuk kelompok nonpregnant yang sesuai; Kemenkes 2023 juga memetakan Hb <8 g/dL ke rujukan lanjutan. | S1; S9 | Sebelumnya ACCEPT_WITH_LIMITS — dipertahankan; Juknis Kemenkes mendukung rujukan kasus berat. | Instruksi urgensi, akses rujukan dan red flags yang disahkan. | _Belum ada_ | _Belum ada_ | _Belum ada_ | `PENDING_CLINICAL_REVIEW` |
| 2026-12-16 | C-07 | `ACCEPT_WITH_LIMITS` | Jangan memaksakan satu urutan prioritas yang menghapus informasi. Pisahkan dimensi kualitas data, temuan Hb, keluhan/konteks, dan tindakan tindak lanjut; jika ada konflik, pertahankan semua penanda relevan. | S1; S9 | Sebelumnya ACCEPT_WITH_LIMITS — dipertahankan; diperjelas bahwa keluaran perlu multidimensi, bukan satu urutan prioritas. | Model keluaran dan resolusi konflik harus disetujui tenaga kesehatan/pemilik produk. | _Belum ada_ | _Belum ada_ | _Belum ada_ | `PENDING_CLINICAL_REVIEW` |
| 2026-12-16 | D-01 | `REVISE` | Waktu/indikasi pemeriksaan Hb harus mengikuti program resmi dan kondisi responden; Juknis Kemenkes 2023 menyebut sasaran program tertentu (remaja putri usia 12 dan 15 yang belum diskrining, serta kelas 7/10 melalui UKS/M), bukan tes universal berbasis masa berlaku hasil 12 bulan. | S9; S10 | Sebelumnya REVISE — dipertahankan; Juknis 2023 memberi sasaran program tertentu, bukan tes universal. | Kesesuaian dengan program lokal dan keputusan klinisi. | _Belum ada_ | _Belum ada_ | _Belum ada_ | `PENDING_CLINICAL_REVIEW` |
| 2026-12-16 | D-02 | `ACCEPT_WITH_LIMITS` | Konsultasi dapat disarankan bila keluhan mengganggu/berulang, ada laporan perdarahan menstruasi yang mengkhawatirkan, atau Hb di bawah cutoff; gunakan bahasa non-diagnostik dan jalur layanan yang tersedia. | S3; S9; S10; S14; S15 | Sebelumnya ACCEPT_WITH_LIMITS — dipertahankan. | Naskah pesan dan ambang eskalasi memerlukan persetujuan klinisi. | _Belum ada_ | _Belum ada_ | _Belum ada_ | `PENDING_CLINICAL_REVIEW` |
| 2026-12-16 | D-03 | `ACCEPT_WITH_LIMITS` | Hb <80 g/L (<8,0 g/dL) adalah anemia berat menurut WHO 2024 pada populasi yang sesuai; Juknis Kemenkes 2023 mengarahkan kasus berat ke rujukan tingkat lanjut. | S1; S9 | Sebelumnya ACCEPT_WITH_LIMITS — dipertahankan. | Pesan dan waktu tindak lanjut yang aman harus disetujui klinisi. | _Belum ada_ | _Belum ada_ | _Belum ada_ | `PENDING_CLINICAL_REVIEW` |
| 2026-12-16 | D-04 | `REVISE` | Pisahkan “perlu evaluasi klinis segera” dari “kondisi gawat darurat”. WHO severity table dan Juknis rujukan tidak menggantikan protokol kegawatdaruratan; jangan menambah red flags tanpa protokol sumber yang disahkan. | S1; S3; S9; S10 | Sebelumnya REVISE — dipertahankan. | Protokol lokal/klinis, kontak layanan darurat, red flags dan penanggung jawab. | _Belum ada_ | _Belum ada_ | _Belum ada_ | `PENDING_CLINICAL_REVIEW` |
| 2026-12-16 | D-05 | `ACCEPT_WITH_LIMITS` | Informasi untuk remaja/orang tua harus netral, mudah dipahami, tidak menakut-nakuti, menjelaskan batas skrining dan pilihan tindak lanjut. Pemrosesan data anak perlu persetujuan orang tua/wali sesuai UU PDP; konseling kesehatan reproduksi remaja memperhatikan privasi/kerahasiaan. | S10; S11; S13 | Sebelumnya ACCEPT_WITH_LIMITS — dipertahankan; UU PDP dan Permenkes 2/2025 ditambahkan. | Perlu kebijakan privasi, peran wali, assent yang sesuai usia, retensi dan prosedur akses data. | _Belum ada_ | _Belum ada_ | _Belum ada_ | `PENDING_CLINICAL_REVIEW` |
| 2026-12-16 | E-01 | `ACCEPT_WITH_LIMITS` | Ditemukan dasar resmi yang lebih kuat: KMK HK.01.07/MENKES/2015/2023 Juknis Integrasi Pelayanan Kesehatan Primer memuat skrining anemia remaja dan program TTD; Permenkes 2/2025 mengatur upaya kesehatan reproduksi remaja; JDIH menyatakan Permenkes 88/2014 masih berlaku. | S8; S9; S10 | Sebelumnya ACCEPT_WITH_LIMITS — dipertahankan, tetapi basis Indonesia diperkuat dengan S9 dan S10; status keberlakuan S9 masih perlu cek. | Kesesuaian ruang lingkup, pemilik program, dan apakah aturan pelaksanaan terbaru mengubah ketentuan. | _Belum ada_ | _Belum ada_ | _Belum ada_ | `PENDING_CLINICAL_REVIEW` |
| 2026-12-16 | E-02 | `ACCEPT_WITH_LIMITS` | Juknis Kemenkes 2023 menyebut TTD untuk remaja putri SMP/SMA kelas 7–12; Permenkes 2/2025 menyebut suplementasi gizi pada remaja putri sesuai ketentuan. Sasaran program tidak sama dengan kriteria terapi individual. | S9; S10 | Sebelumnya ACCEPT_WITH_LIMITS — dipertahankan. | Implementasi program lokal, akses dan kelayakan individu. | _Belum ada_ | _Belum ada_ | _Belum ada_ | `PENDING_CLINICAL_REVIEW` |
| 2026-12-16 | E-03 | `ACCEPT_WITH_LIMITS` | Regimen pencegahan program dapat dijelaskan sebagai informasi: Juknis Kemenkes 2023 menyebut 1 tablet per minggu sepanjang tahun untuk siswi SMP/SMA kelas 7–12 dengan 60 mg besi elemental + 400 mcg asam folat. Ini berbeda dari regimen tata laksana anemia yang tercantum terpisah. | S9; S10 | Sebelumnya ACCEPT_WITH_LIMITS — dipertahankan; sumber resmi Juknis 2023 kini mendukung regimen pencegahan program, bukan dosis terapi. | Klinisi/pemilik program perlu menyetujui redaksi edukasi dan kecocokan produk TTD lokal. | _Belum ada_ | _Belum ada_ | _Belum ada_ | `PENDING_CLINICAL_REVIEW` |
| 2026-12-16 | E-04 | `REVISE` | Edukasi kepatuhan harus suportif dan tidak menyalahkan; Q16/Q17 hanya riwayat penerimaan dan perilaku yang dilaporkan. Jelaskan cara mengakses petugas/program bila ada efek samping atau kesulitan, tanpa mengubah regimen. | S3; S9; S10 | Sebelumnya REVISE — dipertahankan. | Konten edukasi, jalur pelaporan efek samping dan konseling. | _Belum ada_ | _Belum ada_ | _Belum ada_ | `PENDING_CLINICAL_REVIEW` |
| 2026-12-16 | E-05 | `ACCEPT_WITH_LIMITS` | Aplikasi dibatasi pada edukasi program pencegahan TTD dan arahan konsultasi. Pengobatan anemia, pilihan produk/dosis terapi, dan perubahan regimen merupakan ranah tenaga kesehatan. | S9; S10 | Sebelumnya ACCEPT_WITH_LIMITS — dipertahankan. | Daftar konten yang disetujui dan proses pemutakhiran pedoman. | _Belum ada_ | _Belum ada_ | _Belum ada_ | `PENDING_CLINICAL_REVIEW` |
| 2026-12-16 | F-01 | `ACCEPT_WITH_LIMITS` | Q7 tetap dicatat sebagai keluhan konsentrasi umum. Sumber WHO yang ditelaah mencantumkan lelah, pusing, sakit kepala dan sesak sebagai gejala umum nonspesifik, tetapi tidak menetapkan sulit konsentrasi sebagai indikator spesifik anemia. | S3; S9 | Sebelumnya ACCEPT_WITH_LIMITS — dipertahankan. | Makna dan redaksi keluhan menurut responden. | _Belum ada_ | _Belum ada_ | _Belum ada_ | `PENDING_CLINICAL_REVIEW` |
| 2026-12-16 | F-02 | `ACCEPT_WITH_LIMITS` | Q14 mengukur keteraturan menstruasi, bukan volume atau durasi perdarahan. Ketidakteraturan dapat dicatat sebagai konteks untuk konsultasi, tetapi bukan ukuran kehilangan darah. | S3; S10; S14 | Sebelumnya ACCEPT_WITH_LIMITS — dipertahankan. | Interpretasi klinis gangguan menstruasi perlu asesmen terpisah. | _Belum ada_ | _Belum ada_ | _Belum ada_ | `PENDING_CLINICAL_REVIEW` |
| 2026-12-16 | F-03 | `ACCEPT_WITH_LIMITS` | Q15 hanya laporan subjektif bahwa darah lebih banyak/lebih lama dari biasanya; HMB didefinisikan berdampak pada kualitas hidup dan memerlukan asesmen. Jawaban Q15 dapat menjadi alasan konsultasi, bukan diagnosis HMB. | S3; S14; S15 | Sebelumnya ACCEPT_WITH_LIMITS — dipertahankan. | Durasi, dampak, volume dan tanda ketidakstabilan tidak diukur Q15. | _Belum ada_ | _Belum ada_ | _Belum ada_ | `PENDING_CLINICAL_REVIEW` |
| 2026-12-16 | F-04 | `ACCEPT_WITH_LIMITS` | Q8–Q13 dapat dijelaskan secara deskriptif sebagai frekuensi yang dilaporkan; WHO mendukung makanan kaya besi, vitamin C dan efek teh/kopi/kalsium pada absorpsi, tetapi frekuensi kuesioner bukan ukuran asupan atau status besi. | S3; S9 | Sebelumnya ACCEPT_WITH_LIMITS — dipertahankan. | Validitas instrumen konsumsi dan pola makan populasi target. | _Belum ada_ | _Belum ada_ | _Belum ada_ | `PENDING_CLINICAL_REVIEW` |
| 2026-12-16 | F-05 | `REVISE` | BMI remaja harus dihitung dengan BMI-for-age WHO menurut umur dan jenis kelamin; LILA tidak dapat dijadikan indikator anemia dan belum ada cutoff LILA 12–15 yang diverifikasi untuk tujuan ini. | S4 | Sebelumnya REVISE — dipertahankan. | Referensi WHO 2007 dan metode perhitungan yang tervalidasi; status pengukuran Q20. | _Belum ada_ | _Belum ada_ | _Belum ada_ | `PENDING_CLINICAL_REVIEW` |
| 2026-12-16 | F-06 | `ACCEPT_WITH_LIMITS` | Q4–Q6 dapat dikelompokkan sebagai satu klaster keluhan fisik yang tumpang tindih; Q7 tetap keluhan terpisah yang tidak spesifik. Jangan menghitung gejala terkait sebagai bukti independen. | S3; S9 | Sebelumnya ACCEPT_WITH_LIMITS — dipertahankan. | Perlu uji pemahaman dan persetujuan klinisi atas penyajian klaster. | _Belum ada_ | _Belum ada_ | _Belum ada_ | `PENDING_CLINICAL_REVIEW` |

### 7.1 Rekap hasil telaah AI

| Rekomendasi AI | Jumlah |
|---|---:|
| `ACCEPT_WITH_LIMITS` | 22 |
| `REVISE` | 10 |
| `REJECT` | 1 |
| `DEFER` | 1 |
| **Total** | **34** |

Catatan: angka ini adalah rekomendasi telaah AI Stage 6.2.5 dan bukan jumlah
keputusan yang disetujui klinisi. Disposition final Stage 6.3.1 ada di §8.

### 7.2 Keputusan klinis yang masih tertunda

- Seluruh 34 ID: status `PENDING_CLINICAL_REVIEW`.
- Belum ada `CLINICIAN_APPROVED`, `CLINICIAN_REVISED`, `CLINICIAN_REJECTED`, atau `CLINICIAN_DEFERRED`.
- Nama/jabatan tenaga kesehatan dan tanggal review klinis tidak tersedia dan tidak diisi.
- Item `DEFER` B-07 tetap menunggu bukti/kebijakan masa relevansi Hb; item `REJECT` C-04 menolak tes universal otomatis karena ketiadaan Hb 12 bulan terakhir.
- Keputusan final hanya dapat dicatat setelah ada dokumen review klinis yang dapat dirujuk.

### 7.3 Blocker Stage 6.3 (snapshot historis 6.2.5)

Stage 6.3 saat itu **BLOCKED**. Penambahan sumber resmi Kemenkes memperbaiki
evidence TTD dan skrining remaja, tetapi tidak menyelesaikan persetujuan klinis,
validasi status screening, protokol rujukan/emergensi, kebijakan kehamilan dan
pengelolaan data anak. Stage 6.3.1 menetapkan baseline implementasi parsial di
§8; status klinis tetap belum disetujui.

---

## 8. Disposition AI Stage 6.3.1 — 16 Desember 2026

**Jenis:** keputusan AI untuk baseline implementasi, bukan konsultasi atau
persetujuan klinis. **Reviewer manusia:** belum ada. **Tanggal review klinis:**
belum ada. Seluruh 34 ID tetap `PENDING_CLINICAL_REVIEW`.

Model keluaran yang diusulkan: `scope_status`, `data_status`,
`screening_summary`, `hb_assessment`, `pregnancy_status`, `findings`,
`consistency_warnings`, dan `follow_up`. Tidak ada `needs_attention`,
`hb_test_recommended`, `urgent_evaluation`, `test_hb`, atau `urgent`.

| Disposition AI | Jumlah | ID |
|---|---:|---|
| `AI_APPROVED_FOR_IMPLEMENTATION` | 2 | B-01, B-05 |
| `AI_APPROVED_WITH_LIMITATIONS` | 16 | A-01, A-03, B-02, B-03, C-01, D-02, D-03, D-05, E-02, E-04, E-05, F-01, F-02, F-03, F-04, F-06 |
| `AI_REVISED` | 11 | A-02, A-04, B-04, B-06, C-02, C-03, C-05, C-07, D-04, E-03, F-05 |
| `AI_REJECTED` | 2 | C-04, C-06 |
| `AI_DEFERRED` | 3 | B-07, D-01, E-01 |
| **Total** | **34** |  |

Keputusan rinci, batas, dan uji wajib ada di worksheet §14.2. Rekomendasi
`AI_REJECTED` tidak diimplementasikan: C-04 menolak anjuran tes Hb
universal/otomatis; C-06 menolak klasifikasi `urgent_evaluation`. Rekomendasi
`AI_DEFERRED` belum dapat dioperasionalkan: B-07 (masa berlaku Hb), D-01
(trigger tes personal), E-01 (pedoman TTD penuh).

Status perencanaan Stage 6.3.1: `PARTIALLY_READY_FOR_RULE_ENGINE_IMPLEMENTATION`.
Tidak ada `CLINICIAN_APPROVED`; jangan mencatat disposition AI sebagai
persetujuan klinis.
