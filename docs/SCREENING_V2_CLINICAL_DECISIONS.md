# Screening v2 — Final Review `pending_clarification`

Rule Engine v2 (`src/features/screening/v2/rule-engine.ts`) memakai 8 kategori matriks
`Skrining Anemia.pdf` §5. Trigger `supported` tetap aktif; seluruh trigger
`pending_clarification` **tetap nonaktif**. Tinjauan ini mengklasifikasikan setiap
pending terhadap redaksi pertanyaan, pilihan jawaban, kelompok indikator, dan matriks PDF.

Klasifikasi:
- **A. Supported by PDF** — didukung langsung; dapat difinalisasi.
- **B. Not supported** — dokumen tidak memberi dasar; jangan diaktifkan.
- **C. Needs clarification** — ambigu; butuh keputusan client/tenaga kesehatan.

## Tabel pemeriksaan

| Kategori | Pertanyaan | Pilihan jawaban | Trigger saat ini | Hasil | Rujukan PDF | Alasan | Tindakan disarankan |
|---|---|---|---|---|---|---|---|
| K1 Asupan Fe/pola makan | Q1/Q2 | `1–2 hari` | pending | **C** | Matriks §5 K1: "Asupan zat besi kurang/pola makan tidak beragam"; Q1/Q2 opsi "Tidak pernah / 1–2 hari / 3–4 hari / 5–7 hari" | PDF tidak menetapkan ambang frekuensi "kurang"; "1–2 hari" adalah frekuensi terendah non-nol tetapi bukan definisi "kurang". | Tetapkan apakah `1–2 hari` termasuk "kurang". |
| K1 | Q3 | `Jarang` | pending | **C** | Matriks §5 K1 + edukasi "tambahkan sumber vitamin C"; Q3 opsi "Tidak pernah / Jarang / Kadang-kadang / Sering" | Tidak ada ambang "Jarang" = kurang vitamin C. | Tetapkan ambang. |
| K1 | Q4 | `Sering` | pending | **C** | Indikator §3 (kolom 5): "kebiasaan melewatkan makan"; matriks §5 tidak memuat baris "melewatkan makan" | Melewatkan makan disebut sebagai aspek indikator, tetapi tidak ada kategori/edukasi matriks yang eksplisit; "pola makan tidak beragam" tidak identik dengan melewatkan makan. | Konfirmasi apakah Q4 termasuk K1 atau tidak dipetakan. |
| K2 Teh/kopi | Q6 | `Kadang-kadang` | pending | **B** | Matriks §5 K2: "Sering minum teh/kopi berdekatan dengan makan"; Q6 opsi "Sering" | Kategori eksplisit menyebut "Sering"; `Kadang-kadang` bukan `Sering` (tidak boleh disamakan). | Jangan aktifkan; `Kadang-kadang` tetap data. |
| K3 TTD | Q8 | `Sering` | pending | **C** | Matriks §5 K3: "Tidak rutin mengonsumsi TTD"; Q8 opsi "Selalu / Sering / Kadang-kadang / Tidak pernah / Tidak berlaku" | "Tidak rutin" tidak mendefinisikan apakah `Sering` (bukan `Selalu`) termasuk tidak rutin. | Tetapkan apakah `Sering` termasuk tidak rutin. |
| K3 | Q7 | `Tidak ingat` | pending | **B** | Matriks §5 K3; Q7 opsi "Ya / Tidak / Tidak ingat" | `Tidak ingat` tidak boleh disamakan dengan `Tidak`; tidak ada dasar untuk menyimpulkan tidak rutin. | Jangan aktifkan; simpan sebagai data. |
| K4 Menstruasi | Q16 | `Banyak` | pending | **B** | Matriks §5 K4: "Menstruasi ... sangat banyak ..."; Q16 opsi "Sedikit / Sedang / Banyak / Sangat banyak / Sulit menilai" | Kategori eksplisit "sangat banyak"; `Banyak` tidak boleh disamakan dengan `Sangat banyak`. | Jangan aktifkan; `Banyak` tetap data. |
| K4 | Q17 | `Sering` | pending | **C** | Matriks §5 K4 "sangat banyak"; Indikator §3 (kolom 4): "banyaknya perdarahan"; Q17 (ganti pembalut 1–2 jam/kebocoran/gumpalan) | Q17 menggambarkan perdarahan praktis berat, tetapi PDF tidak memetakan Q17 ke "sangat banyak" secara eksplisit. | Tetapkan apakah Q17 `Sering` memenuhi K4. |
| K5 Diet | Q19 | `Pernah, tetapi sudah tidak` | pending | **C** | Matriks §5 K5: "Diet ketat/pembatasan makan berkepanjangan"; Q19 opsi "Pernah, tetapi sudah tidak" | Riwayat diet ketat dalam waktu lama, tetapi sudah berhenti; "berkepanjangan" tidak menyatakan harus sedang berlangsung. Tidak boleh disamakan dengan `Ya, masih`. | Tetapkan apakah riwayat (sudah berhenti) relevan untuk K5. |
| K5 | Q5 | `Ya, rutin` | pending | **C** | Matriks §5 K5: "Diet ketat/pembatasan makan berkepanjangan"; Q5 "sedang menjalani diet atau membatasi jenis/jumlah makanan untuk menurunkan berat badan" | Q5 menyebut diet/pembatasan untuk menurunkan berat badan; tidak eksplisit "ketat" atau "berkepanjangan". | Tetapkan apakah Q5 `Ya, rutin` termasuk K5. |
| K6 Riwayat kesehatan | Q22/Q25 | `Tidak tahu` | pending | **B** | Matriks §5 K6: "Riwayat penyakit menahun, perdarahan, anemia/kelainan darah, atau riwayat talasemia keluarga"; Q22/Q25 | `Tidak tahu` tidak boleh disamakan dengan `Ya`; tidak ada dasar mengaktifkan faktor. | Jangan aktifkan; simpan sebagai data. |
| K7 Gejala | Q28 | `Sering` / `Hampir setiap hari` | pending | **C** | Matriks §5 K7 mencantumkan "lelah, lemas, pusing, sakit kepala, berdebar, atau sesak saat aktivitas" (tanpa sulit konsentrasi); Indikator §3 (kolom 7) & §6 menyebut "sulit konsentrasi" | Q28 (mengantuk/sulit konsentrasi) ada di indikator §3/§6, tetapi tidak dicantumkan pada baris kategori K7 di matriks §5. | Tetapkan apakah Q28 termasuk K7 atau data saja. |
| K8 Tampak pucat | Q30 | `Tidak yakin` | pending | **B** | Matriks §5 K8: "Tampak pucat pada konjungtiva/telapak tangan/bibir"; Q30 opsi "Tidak / Ya / Tidak yakin" | `Tidak yakin` tidak boleh disamakan dengan `Ya`; bukan bukti pucat. | Jangan aktifkan; simpan sebagai data. |

## 1. Sudah dapat difinalisasi dari PDF
- **Trigger `supported` yang ada tetap aktif** (lihat daftar di kode/`CLINICAL_DECISIONS` sebelumnya) — tidak diubah.
- **B (not supported) — diputuskan: jangan aktifkan:**
  - K2 Q6 `Kadang-kadang`
  - K3 Q7 `Tidak ingat`
  - K4 Q16 `Banyak`
  - K6 Q22/Q25 `Tidak tahu`
  - K8 Q30 `Tidak yakin`
- Tidak ada pemetaan pending yang dapat dipromosikan menjadi **A** tanpa menambah interpretasi di luar PDF.

## 2. Masih membutuhkan keputusan client/tenaga kesehatan (C)
- K1: Q1/Q2 `1–2 hari`; Q3 `Jarang`; Q4 `Sering`.
- K3: Q8 `Sering`.
- K4: Q17 `Sering`.
- K5: Q19 `Pernah, tetapi sudah tidak`; Q5 `Ya, rutin`.
- K7: Q28 `Sering`/`Hampir setiap hari`.

Selama keputusan belum ada, seluruh item di atas tetap `pending_clarification` di kode
dan **tidak diaktifkan**.

## Catatan konsistensi
- Data tanpa interpretasi: Q10–Q12 (pengetahuan), Q20 (pica), Q21 (donor), Q13 (usia),
  Q14 (keteraturan siklus), serta semua jawaban `Tidak ingin menjawab`/kosong.
- Tidak ada skor/kategori risiko/diagnosis.
- Wiring end-to-end (UI 30 Q, DB/RPC, histori, Admin, AI, hapus alur lama) tetap ditunda
  sampai keputusan C di atas tersedia.
