# HEMOSYS — Clinical Decision Worksheet

**Versi:** 1.5-draft (Stage 6.3.3 — safety and contract hardening)  
**Tanggal:** 16 Desember 2026  
**Status dokumen:** bahan keputusan; **baseline AI-proposed**, bukan persetujuan
klinis. Seluruh 34 keputusan tetap `PENDING_CLINICAL_REVIEW`.  
**Dasar:** hasil Stage 6.2.2 dan konsolidasi Stage 6.2.5
(`CLINICAL_EVIDENCE_BASE.md`, `SCREENING_RULES_SPECIFICATION.md`,
`CLINICAL_REVIEW_REGISTER.md`). Format pengisian review ada di
`CLINICAL_REVIEW_LOG.md`.

**Stage 6.3.1:** §14 menetapkan disposition AI dan keputusan operasional untuk
34 ID. §13.2 tetap disimpan sebagai riwayat telaah AI sebelumnya; disposition
§14 adalah baseline implementasi yang berlaku. Status akhir:
`PARTIALLY_READY_FOR_RULE_ENGINE_IMPLEMENTATION`, bukan persetujuan klinis.

**Stage 6.3.3:** kontrak keluaran di-hardening tanpa mengubah 34 keputusan
klinis. `out_of_scope` memakai `not_assessed`/`not_applicable`; validasi Hb
teknis tidak memakai batas atas klinis universal; `120 g/dL` adalah masalah
satuan; follow-up Hb valid tidak dihapus oleh data kuesioner yang tidak lengkap.
Keputusan ini provisional dan `PENDING_CLINICAL_REVIEW`.

## 1. Tujuan dan Batas

Dokumen ini menyiapkan keputusan yang masih terbuka sebelum screening
intelligence diimplementasikan. Dokumen ini:

- tidak mengubah 20 pertanyaan kuesioner;
- tidak membuat skor, kategori final, rule engine, endpoint, AI, atau database;
- tidak menetapkan dosis/jadwal TTD;
- tidak menggantikan persetujuan tenaga kesehatan;
- tidak boleh dianggap sebagai protokol diagnosis atau kegawatdaruratan.

Status yang dipakai:

| Status | Arti |
|---|---|
| `OPEN` | Keputusan sudah diidentifikasi, tetapi pemilik/arah keputusan belum ditetapkan. |
| `NEEDS_CLINICAL_REVIEW` | Memerlukan penilaian dan keputusan tenaga kesehatan. |
| `EVIDENCE_INSUFFICIENT` | Evidence yang tersedia belum cukup untuk mengambil keputusan. |
| `READY_FOR_APPROVAL` | Bahan dan nilai sudah siap; tinggal persetujuan tertulis. Bukan berarti sudah disetujui. |
| `APPROVED` | Hanya dipakai bila ada bukti persetujuan nyata dari tenaga kesehatan/pemilik program. |
| `REJECTED` | Ditolak dalam review; alasan dan riwayat wajib disimpan. |
| `DEFERRED` | Ditunda; alasan, penanggung jawab, dan waktu review ulang wajib dicatat. |

**Tidak ada item `APPROVED` dalam dokumen ini.**

**Tiga lintasan status yang harus dibedakan:**

| Lintasan | Kosakata | Arti |
|---|---|---|
| Administratif lama (§3–§12) | `OPEN`, `NEEDS_CLINICAL_REVIEW`, `EVIDENCE_INSUFFICIENT`, `READY_FOR_APPROVAL`, `APPROVED`, `REJECTED`, `DEFERRED` | Snapshot kesiapan dokumen; bukan rekomendasi AI dan bukan persetujuan klinis. |
| Telaah AI (§13.2) | `ACCEPT_WITH_LIMITS`, `REVISE`, `REJECT`, `DEFER` | Rekomendasi telaah evidence; **bukan** status klinis. |
| Status tenaga kesehatan (§13.1) | `PENDING_CLINICAL_REVIEW`, `CLINICIAN_APPROVED`, `CLINICIAN_REVISED`, `CLINICIAN_REJECTED`, `CLINICIAN_DEFERRED` | Keputusan klinis; saat ini seluruh 34 ID `PENDING_CLINICAL_REVIEW`. |

Kata `APPROVED` pada tabel lama tidak boleh dipakai untuk menyatakan rekomendasi AI disetujui klinis. Tidak ada `CLINICIAN_APPROVED` di dokumen ini.

## 2. Ringkasan Evidence yang Menjadi Dasar

| Sumber | Yang terverifikasi | Batas |
|---|---|---|
| S1 WHO 2024 | Cutoff Hb dan severity; koreksi elevasi/merokok; cutoff kehamilan | Nonpregnant; kehamilan berbeda |
| S2 WHO 2011 | Cutoff dan severity yang sama | Pedoman lama; tetap konsisten dengan S1 |
| S3 WHO 2025 | Gejala tidak spesifik; HMB dapat menyebabkan anemia; teh/kopi menghambat absorpsi | Bukan diagnosis; Q7 tidak disebut |
| S4 WHO BMI-for-age | Cutoff z-score 5–19 tahun | Butuh usia/jenis kelamin; bukan bukti anemia |
| S5 NICE NG88 | HMB berbasis kualitas hidup; FBC untuk HMB | Bukan pedoman khusus remaja |
| S6/S7 Kemenkes 2022 | Rilis program TTD dan saran cek Hb | Rilis berita; bukan pedoman/dosis |
| S8 Permenkes 88/2014 | Metadata/status “Berlaku” terverifikasi | Isi teknis/dosis/jadwal belum diverifikasi; bukan dasar resep |

**Blocker utama Stage 6.2.2:** usia belum dibatasi; kehamilan tidak diketahui;
Hb g/dL vs g/L; batas waktu Hb; kategori belum disetujui; `hb_test_recommended`
tidak sesuai untuk Hb rendah; TTD belum berbasis pedoman; protokol urgent belum
ada.

## 3. Keputusan Populasi dan Cakupan

| ID | Permasalahan | Evidence | Alternatif | Risiko | Keputusan tenaga kesehatan | Status |
|---|---|---|---|---|---|---|
| A-01 | Apakah HEMOSYS hanya menerima usia 12–15 tahun? | S1: cutoff 12–14 dan 15–65 nonpregnant; target program remaja putri | (a) Batasi 12–15; (b) izinkan usia lain dengan cutoff berbeda; (c) tolak di luar rentang | Cutoff salah bila usia tidak sesuai; responden sah kehilangan akses | Belum ada | NEEDS_CLINICAL_REVIEW |
| A-02 | Bagaimana menangani responden di luar 12–15? | S1: 5–11 tahun <115 g/L; 15–65 nonpregnant <120 g/L | (a) Tolak dengan pesan; (b) tandai `insufficient_data`/di luar cakupan; (c) alihkan ke jalur usia lain | Hasil menyesatkan; diskriminasi akses | Belum ada | NEEDS_CLINICAL_REVIEW |
| A-03 | Kapan cutoff nonpregnant boleh dipakai? | S1 memisahkan nonpregnant dan kehamilan | (a) Hanya bila status kehamilan jelas; (b) asumsi nonpregnant + disclaimer; (c) tunda hasil Hb | Cutoff <120 terlalu tinggi/rendah untuk kehamilan | Belum ada | NEEDS_CLINICAL_REVIEW |
| A-04 | Perlu klarifikasi kehamilan atau pembatasan populasi? | Kehamilan tidak ditanyakan; S1 memakai trimester pertama/ketiga <110, kedua <105 g/L | (a) Tambah pertanyaan (harus lewat pemilik instrumen); (b) klarifikasi di luar kuesioner; (c) batasi populasi | Kehamilan tidak terdeteksi; cutoff salah | Belum ada; **jangan tambah pertanyaan tanpa persetujuan** | NEEDS_CLINICAL_REVIEW |

## 4. Keputusan Interpretasi Hb

| ID | Permasalahan | Evidence | Alternatif | Risiko | Keputusan tenaga kesehatan | Status |
|---|---|---|---|---|---|---|
| B-01 | Konversi g/dL ke g/L | Q19 memakai g/dL; S1/S2 memakai g/L | (a) `g/dL × 10`; (b) bandingkan dengan 12.0 g/dL; (c) minta satuan eksplisit | Unit error; 12.0 dibaca 120 g/L atau 120 g/dL | Belum ada; bahan teknis siap | READY_FOR_APPROVAL |
| B-02 | Cutoff Hb berdasarkan WHO 2024 | S1 Tabel 2: 12–14 nonpregnant girls <120; 15–65 nonpregnant women <120; 5–11 <115 | (a) Pakai tabel usia; (b) hanya 12–15; (c) tunda bila usia/kehamilan tidak jelas | Cutoff salah per usia/kehamilan | Belum ada; nilai siap, penerapan bergantung A-01/A-03 | READY_FOR_APPROVAL |
| B-03 | Klasifikasi severity | S1 Tabel 3 dan S2 Tabel 1: 110–119/80–109/<80 g/L untuk 12–14 girls dan nonpregnant 15–65 | (a) Tampilkan mild/moderate/severe; (b) hanya “di bawah cutoff”; (c) severity tanpa label urgensi | Label berlebihan; kesan diagnosis | Belum ada; angka siap, wording belum | READY_FOR_APPROVAL |
| B-04 | Format dan rentang nilai Hb | Validasi saat ini hanya positif dan ≤10000; tidak ada batas biologis | (a) Tetapkan rentang wajar (mis. 1–25 g/dL); (b) tolak nilai di luar rentang; (c) minta konfirmasi | Nilai 120 g/dL lolos; false negative | Belum ada | NEEDS_CLINICAL_REVIEW |
| B-05 | Hb kosong/invalid bukan normal | S3: anemia dinilai dari Hb; tidak ada Hb berarti tidak dapat dinilai | (a) `hb_not_available`/`hb_invalid`; (b) `insufficient_data`; (c) tolak submit | Menganggap normal; false negative | Belum ada; prinsip “bukan normal” siap | READY_FOR_APPROVAL |
| B-06 | Tindakan untuk Hb kosong/invalid | Tidak ada pedoman khusus; S6 hanya saran cek berkala | (a) Anjuran tes; (b) edukasi; (c) konsultasi bila ada faktor risiko | Tes berlebih/kurang | Belum ada | NEEDS_CLINICAL_REVIEW |
| B-07 | Batas waktu Hb dianggap relevan | Tidak ada definisi resmi; S6 menyebut 6–12 bulan sebagai saran program | (a) 6 bulan; (b) 12 bulan; (c) tandai historis tanpa batas; (d) minta tanggal | Hasil lama dipakai sebagai terkini | Belum ada | EVIDENCE_INSUFFICIENT |

## 5. Keputusan Status Screening

| ID | Permasalahan | Evidence | Alternatif | Risiko | Keputusan tenaga kesehatan | Status |
|---|---|---|---|---|---|---|
| C-01 | Definisi dan pemicu `insufficient_data` | Tidak ada pedoman; aturan validasi instrumen | (a) Q wajib kosong/invalid/kontradiktif; (b) hanya Hb invalid; (c) kombinasikan dengan warning | Menahan hasil padahal data cukup | Belum ada | NEEDS_CLINICAL_REVIEW |
| C-02 | Definisi dan pemicu `no_specific_findings` | Tidak ada pedoman; hanya logika | (a) Data lengkap tanpa temuan; (b) sertakan edukasi umum; (c) hapus kategori | Rasa aman palsu; anemia tanpa gejala | Belum ada | NEEDS_CLINICAL_REVIEW |
| C-03 | Definisi dan pemicu `needs_attention` | S3 mendukung gejala/faktor sebagai asosiasi | (a) Satu faktor; (b) beberapa faktor; (c) hanya keluhan | Alarm berlebih; false positive | Belum ada | NEEDS_CLINICAL_REVIEW |
| C-04 | `hb_test_recommended` bila belum ada Hb | S6 menyarankan cek Hb 6–12 bulan; bukan pedoman | (a) Anjuran tes bila ada risiko; (b) edukasi saja; (c) tes universal | Tes berlebih; kecemasan | Belum ada | NEEDS_CLINICAL_REVIEW |
| C-05 | `hb_test_recommended` bila Hb sudah rendah | Tidak ada dasar untuk “tes ulang” saat Hb <120 | (a) Pisahkan kategori evaluasi klinis; (b) gunakan `needs_attention`; (c) hapus status ini untuk Hb rendah | Saran tes ulang menunda evaluasi | Belum ada; **nama pengganti belum final** | NEEDS_CLINICAL_REVIEW |
| C-06 | Definisi dan pemicu `urgent_evaluation` | S1/S2 mendukung severe <80; bukan protokol kegawatan | (a) Hanya Hb <80; (b) Hb <80 + red flags; (c) hanya setelah asesmen klinis | Rujukan berlebih atau keterlambatan | Belum ada | NEEDS_CLINICAL_REVIEW |
| C-07 | Urutan prioritas status | Desain; belum ada validasi | (a) urgent > hb_test > attention > no_specific > insufficient; (b) prioritas berbeda | Status salah menimpa temuan penting | Belum ada | NEEDS_CLINICAL_REVIEW |

Catatan:

- `hb_test_recommended` perlu dipisahkan menjadi “belum ada hasil Hb” dan
  “sudah ada hasil Hb rendah”. Untuk yang kedua, tes ulang bukan tindakan yang
  tepat tanpa alasan klinis.
- Kategori pengganti (mis. “evaluasi klinis”) adalah nama kerja, bukan
  keputusan final.

### 5.1 Detail false positive/false negative

| Status | False positive | False negative |
|---|---|---|
| `insufficient_data` | Data sebenarnya cukup tetapi ditolak aturan kaku | Data lengkap tetapi tidak diproses karena warning |
| `no_specific_findings` | Memberi kesan aman meski ada risiko tak terukur | Anemia/defisiensi besi tanpa gejala |
| `needs_attention` | Gejala nonspesifik memicu perhatian berlebih | Keluhan ringan/tidak dilaporkan |
| `hb_test_recommended` | Tes berlebih pada risiko rendah | Hb rendah sudah ada tetapi disuruh tes lagi |
| `urgent_evaluation` | Rujukan berlebih | Red flag tidak ditanyakan; gejala berat tidak terdeteksi |

## 6. Keputusan Rujukan dan Tindak Lanjut

| ID | Permasalahan | Evidence | Alternatif | Risiko | Keputusan tenaga kesehatan | Status |
|---|---|---|---|---|---|---|
| D-01 | Kapan menyarankan pemeriksaan Hb | S6 hanya rilis program; tidak ada pedoman skrining universal | (a) Faktor risiko; (b) semua responden; (c) hanya jika Hb tidak ada | Tes berlebih/kurang | Belum ada | EVIDENCE_INSUFFICIENT |
| D-02 | Kapan menyarankan konsultasi tenaga kesehatan | S3 menyarankan bicara dengan tenaga kesehatan bila gejala; S5 untuk HMB | (a) Keluhan mengganggu; (b) faktor risiko; (c) Hb rendah | Rujukan berlebih/kurang | Belum ada | NEEDS_CLINICAL_REVIEW |
| D-03 | Arti Hb <80 g/L | S1/S2: severe anemia | (a) Tandai severe; (b) tambahkan instruksi evaluasi; (c) keduanya | Label berlebihan; kepanikan | Belum ada; definisi severe siap | READY_FOR_APPROVAL |
| D-04 | Membedakan evaluasi klinis segera dan gawat darurat | Tidak ada red flags di kuesioner; S1/S2 bukan protokol kegawatan | (a) Evaluasi klinis segera; (b) gawat darurat hanya dengan red flags; (c) rujuk semua Hb <80 | Keterlambatan atau rujukan berlebih | Belum ada; **jangan buat red flags baru tanpa sumber** | NEEDS_CLINICAL_REVIEW |
| D-05 | Informasi untuk responden dan orang tua/wali | S3 edukasi umum; belum ada naskah disetujui | (a) Ringkasan temuan; (b) ajakan konsultasi; (c) batas privasi/consent | Salah paham, privasi, kepanikan | Belum ada | NEEDS_CLINICAL_REVIEW |

## 7. Keputusan TTD

| ID | Permasalahan | Evidence | Alternatif | Risiko | Keputusan tenaga kesehatan | Status |
|---|---|---|---|---|---|---|
| E-01 | Pedoman resmi Indonesia yang berlaku | S8 metadata/status “Berlaku” terverifikasi, isi teknis belum; S9 memuat program TTD | (a) Dapatkan isi Permenkes 88/2014; (b) pedoman Kemenkes terbaru; (c) tunda fitur TTD | Informasi salah | Belum ada | EVIDENCE_INSUFFICIENT |
| E-02 | Kelompok sasaran TTD | S6/S7: siswi SMP/SMA; bukan pedoman klinis | (a) Semua remaja putri; (b) hanya yang anemia; (c) sesuai program sekolah | Cakupan salah | Belum ada | NEEDS_CLINICAL_REVIEW |
| E-03 | Dosis dan jadwal TTD | S9/S10 memuat regimen pencegahan program; dosis terapi individual belum terverifikasi | (a) Hanya tampilkan regimen pencegahan program sebagai informasi; (b) jangan tampilkan dosis terapi; (c) arahkan ke petugas | Bahaya klinis | Belum ada; **jangan pakai rilis berita sebagai dasar dosis terapi** | EVIDENCE_INSUFFICIENT |
| E-04 | Edukasi kepatuhan TTD | Q17 hanya laporan kepatuhan; tidak ada validasi | (a) Edukasi umum; (b) pengingat; (c) klarifikasi inkonsistensi | Menyalahkan responden; data salah | Belum ada | NEEDS_CLINICAL_REVIEW |
| E-05 | Batas rekomendasi TTD oleh aplikasi | Tidak ada katalog TTD approved | (a) Hanya edukasi; (b) edukasi + arahkan petugas; (c) tanpa TTD | Aplikasi memberi anjuran di luar kewenangan | Belum ada | NEEDS_CLINICAL_REVIEW |

## 8. Keputusan Pertanyaan dan Interpretasi

| ID | Permasalahan | Evidence | Alternatif | Risiko | Keputusan tenaga kesehatan | Status |
|---|---|---|---|---|---|---|
| F-01 | Q7 sulit berkonsentrasi | Tidak disebut sebagai gejala anemia di S3 | (a) Bukan temuan anemia; (b) keluhan umum; (c) keluarkan dari klaster | Klaster gejala berlebihan | Belum ada | EVIDENCE_INSUFFICIENT |
| F-02 | Q14 menstruasi tidak teratur | S3: perdarahan menstruasi dapat menyebabkan anemia; keteraturan tidak sama dengan jumlah darah | (a) Konteks saja; (b) faktor risiko; (c) perlu klarifikasi | False positive | Belum ada | NEEDS_CLINICAL_REVIEW |
| F-03 | Q15 darah lebih banyak/lama | S5: HMB berbasis gangguan kualitas hidup; Q15 bukan definisi HMB | (a) Laporan saja; (b) alasan asesmen; (c) label menoragia (jangan) | Diagnosis subjektif | Belum ada | NEEDS_CLINICAL_REVIEW |
| F-04 | Ambang frekuensi Q8–Q13 | S3 mendukung arah gizi; tidak ada ambang tervalidasi | (a) Gunakan “jarang/1–2 kali”; (b) hanya deskriptif; (c) tanpa ambang | Skor/asupan palsu | Belum ada | EVIDENCE_INSUFFICIENT |
| F-05 | Q20 LILA dan antropometri | S4 BMI-for-age; LILA remaja tanpa cutoff terverifikasi | (a) Hanya BMI-for-age; (b) LILA data mentah; (c) keduanya dengan label | Kesimpulan gizi/anemia salah | Belum ada | NEEDS_CLINICAL_REVIEW |
| F-06 | Klaster gejala yang saling berkaitan | S3 gejala tumpang tindih; tidak ada bukti independen | (a) Satu klaster; (b) hitung terpisah (jangan); (c) hanya konteks | Double counting; false positive | Belum ada | NEEDS_CLINICAL_REVIEW |

## 9. Ringkasan untuk Tenaga Kesehatan

### Apa itu HEMOSYS?
HEMOSYS adalah alat bantu skrining awal untuk remaja putri. Tujuannya membantu
mengenali keluhan dan faktor risiko anemia, lalu mengarahkan responden untuk
mendapatkan pemeriksaan atau konsultasi yang tepat.

### Siapa yang dilayani?
Rencana awal: remaja putri usia 12–15 tahun. Namun batas usia, status kehamilan,
dan penggunaan cutoff Hb masih perlu diputuskan. Saat ini HEMOSYS belum
menetapkan batas tersebut sebagai keputusan final.

### Bagaimana screening direncanakan?
1. Responden mengisi 20 pertanyaan SIRANI.
2. Bila tersedia, hasil Hb dan tanggalnya dicatat.
3. Sistem menyusun temuan dan status screening yang **belum final**.
4. Sistem menyampaikan edukasi dan anjuran yang **belum disetujui**.
5. Tenaga kesehatan tetap menjadi penentu diagnosis dan tindakan.

### Batas penting
- HEMOSYS **bukan alat diagnosis** dan tidak boleh menyatakan “anemia” atau
  “tidak anemia”.
- HEMOSYS tidak menggantikan pemeriksaan fisik atau laboratorium.
- HEMOSYS tidak menetapkan dosis atau jadwal TTD.
- HEMOSYS tidak boleh menunda pertolongan medis.
- Hasil Hb tanpa data kehamilan/usia yang jelas tidak dapat ditafsirkan secara
  pasti.

### Keputusan yang perlu diberikan
1. Apakah populasi dibatasi 12–15 tahun? Bagaimana di luar rentang itu?
2. Apakah status kehamilan perlu diklarifikasi atau populasi dibatasi?
3. Apakah cutoff Hb <120 g/L dipakai hanya untuk nonpregnant?
4. Berapa rentang Hb yang dianggap valid, dan berapa lama hasil Hb dianggap
   relevan?
5. Apakah lima status screening dipertahankan, diubah, atau digabung?
6. Bagaimana menghindari “tes Hb lagi” ketika Hb sudah rendah?
7. Kapan responden perlu konsultasi, evaluasi segera, atau gawat darurat?
8. Apakah TTD hanya menjadi edukasi, atau boleh menampilkan dosis/jadwal?
9. Apakah Q7, Q14, Q15, Q8–Q13, dan Q20 boleh menjadi pemicu status, atau hanya
   konteks?

### Pertanyaan yang harus dijawab sebelum implementasi
1. Siapa yang berwenang menyetujui cutoff dan kategori?
2. Apakah ada pedoman Indonesia terbaru yang harus dipakai?
3. Apakah data kehamilan boleh dikumpulkan, dan bagaimana caranya?
4. Apakah hasil Hb boleh ditampilkan kepada responden/orang tua?
5. Apa pesan yang aman untuk Hb rendah/berat?
6. Bagaimana menangani jawaban kosong dan kontradiktif?
7. Apakah aplikasi boleh menyebut “anemia berat” atau hanya “di bawah ambang”?
8. Bagaimana audit dan penarikan keputusan bila pedoman berubah?

## 10. Crosswalk ID Worksheet ke Clinical Review Register

ID `A-01`–`F-06` adalah ID kerja untuk review. ID `CR-xxx` adalah ID
persetujuan pada `CLINICAL_REVIEW_REGISTER.md`. Tabel ini memastikan setiap
keputusan worksheet dapat dilacak ke register.

| ID worksheet | CR register | Status saat ini | Catatan |
|---|---|---|---|
| A-01 | CR-027 | NEEDS_CLINICAL_REVIEW |  |
| A-02 | CR-027 | NEEDS_CLINICAL_REVIEW |  |
| A-03 | CR-026, CR-004 | NEEDS_CLINICAL_REVIEW | Satu keputusan dapat memengaruhi lebih dari satu CR. |
| A-04 | CR-026 | NEEDS_CLINICAL_REVIEW |  |
| B-01 | CR-028 | READY_FOR_APPROVAL |  |
| B-02 | CR-004, CR-026 | READY_FOR_APPROVAL | Satu keputusan dapat memengaruhi lebih dari satu CR. |
| B-03 | CR-005 | READY_FOR_APPROVAL |  |
| B-04 | CR-028 | NEEDS_CLINICAL_REVIEW |  |
| B-05 | CR-019 | READY_FOR_APPROVAL |  |
| B-06 | CR-012, CR-019 | NEEDS_CLINICAL_REVIEW | Satu keputusan dapat memengaruhi lebih dari satu CR. |
| B-07 | CR-007 | EVIDENCE_INSUFFICIENT |  |
| C-01 | CR-019, CR-003 | NEEDS_CLINICAL_REVIEW | Satu keputusan dapat memengaruhi lebih dari satu CR. |
| C-02 | CR-003 | NEEDS_CLINICAL_REVIEW |  |
| C-03 | CR-003 | NEEDS_CLINICAL_REVIEW |  |
| C-04 | CR-012 | NEEDS_CLINICAL_REVIEW |  |
| C-05 | CR-029 | NEEDS_CLINICAL_REVIEW |  |
| C-06 | CR-011, CR-034 | NEEDS_CLINICAL_REVIEW | Satu keputusan dapat memengaruhi lebih dari satu CR. |
| C-07 | CR-021 | NEEDS_CLINICAL_REVIEW |  |
| D-01 | CR-012 | EVIDENCE_INSUFFICIENT |  |
| D-02 | CR-003, CR-015 | NEEDS_CLINICAL_REVIEW | Satu keputusan dapat memengaruhi lebih dari satu CR. |
| D-03 | CR-005 | READY_FOR_APPROVAL |  |
| D-04 | CR-011, CR-034, CR-010 | NEEDS_CLINICAL_REVIEW | Satu keputusan dapat memengaruhi lebih dari satu CR. |
| D-05 | CR-015, CR-016, CR-023 | NEEDS_CLINICAL_REVIEW | Satu keputusan dapat memengaruhi lebih dari satu CR. |
| E-01 | CR-013, CR-014, CR-030 | EVIDENCE_INSUFFICIENT | Satu keputusan dapat memengaruhi lebih dari satu CR. |
| E-02 | CR-013, CR-030 | NEEDS_CLINICAL_REVIEW | Satu keputusan dapat memengaruhi lebih dari satu CR. |
| E-03 | CR-014, CR-030 | EVIDENCE_INSUFFICIENT | Satu keputusan dapat memengaruhi lebih dari satu CR. |
| E-04 | CR-013 | NEEDS_CLINICAL_REVIEW |  |
| E-05 | CR-015 | NEEDS_CLINICAL_REVIEW |  |
| F-01 | CR-002, CR-032 | EVIDENCE_INSUFFICIENT | Satu keputusan dapat memengaruhi lebih dari satu CR. |
| F-02 | CR-002 | NEEDS_CLINICAL_REVIEW |  |
| F-03 | CR-009, CR-033 | NEEDS_CLINICAL_REVIEW | Satu keputusan dapat memengaruhi lebih dari satu CR. |
| F-04 | CR-002 | EVIDENCE_INSUFFICIENT |  |
| F-05 | CR-018, CR-031 | NEEDS_CLINICAL_REVIEW | Satu keputusan dapat memengaruhi lebih dari satu CR. |
| F-06 | CR-002, CR-032 | NEEDS_CLINICAL_REVIEW | Satu keputusan dapat memengaruhi lebih dari satu CR. |

CR yang tidak muncul di crosswalk (CR-001, CR-006, CR-008, CR-017, CR-020,
CR-022, CR-024, CR-025) adalah item AI, consent, pemeriksaan instrumen, atau
kebijakan produk yang tidak termasuk 34 keputusan klinis worksheet ini. CR-006
dan CR-008 tetap perlu ditinjau sebagai keterbatasan interpretasi Hb.

`OUT_OF_SCOPE` yang disebut pada rekomendasi AI A-02 adalah status administratif
untuk responden di luar cakupan, bukan kategori klinis dan belum diadopsi.

## 11. Status Kesiapan Stage 6.3 (snapshot sebelum telaah AI terbaru)

**Catatan:** bagian ini adalah snapshot historis sebelum telaah AI final. Stage
6.3.1 §14 menggantikan status perencanaan ini; tabel di bawah dipertahankan
sebagai riwayat dan tidak boleh dipakai sebagai status implementasi terbaru.

**Snapshot Stage 6.3 saat itu: BLOCKED (historis).**

Alasannya:

- belum ada keputusan tertulis tentang populasi/usia/kehamilan;
- cutoff Hb sudah berbasis WHO, tetapi penerapannya belum disetujui;
- konversi dan rentang Hb belum ditetapkan;
- lima status screening masih usulan;
- `hb_test_recommended` belum diperbaiki untuk Hb rendah;
- TTD belum memiliki pedoman resmi yang terverifikasi;
- protokol rujukan/urgent dan red flags belum disetujui;
- belum ada satu pun item `APPROVED`.

| Blocker | ID worksheet | CR terkait | Status |
|---|---|---|---|
| Populasi/usia | A-01, A-02 | CR-027 | NEEDS_CLINICAL_REVIEW |
| Kehamilan/cakupan nonpregnant | A-03, A-04 | CR-026, CR-004 | NEEDS_CLINICAL_REVIEW |
| Unit dan rentang Hb | B-01, B-04 | CR-028 | READY_FOR_APPROVAL (konversi); NEEDS_CLINICAL_REVIEW (rentang) |
| Batas waktu Hb | B-07 | CR-007 | EVIDENCE_INSUFFICIENT |
| Kategori/prioritas status | C-01–C-07 | CR-003, CR-011, CR-012, CR-019, CR-021, CR-029 | NEEDS_CLINICAL_REVIEW |
| Hb rendah tetapi “tes lagi” | C-05 | CR-029 | NEEDS_CLINICAL_REVIEW |
| Rujukan/urgent/red flags | D-01–D-05 | CR-010, CR-011, CR-012, CR-034 | NEEDS_CLINICAL_REVIEW / EVIDENCE_INSUFFICIENT |
| TTD | E-01–E-05 | CR-013, CR-014, CR-030 | EVIDENCE_INSUFFICIENT / NEEDS_CLINICAL_REVIEW |
| Interpretasi pertanyaan | F-01–F-06 | CR-002, CR-009, CR-018, CR-031, CR-032, CR-033 | NEEDS_CLINICAL_REVIEW / EVIDENCE_INSUFFICIENT |
| Persetujuan tertulis | semua | semua | 0 APPROVED |

Pada snapshot historis ini, Stage 6.3 dinyatakan belum boleh dimulai sebelum
keputusan prasyarat memiliki dasar evidence dan persetujuan tertulis. Stage 6.3.1
§14 menetapkan baseline AI-proposed untuk perencanaan, bukan persetujuan klinis.

## 12. Jejak Dokumen

- `docs/CLINICAL_EVIDENCE_BASE.md` — evidence dan batas.
- `docs/SCREENING_RULES_SPECIFICATION.md` — usulan aturan/status.
- `docs/SCREENING_RECOMMENDATION_CATALOG.md` — usulan rekomendasi.
- `docs/CLINICAL_REVIEW_REGISTER.md` — register persetujuan/blocker.
- `docs/CLINICAL_REVIEW_LOG.md` — format dan riwayat hasil review.
- `docs/SCREENING_TEST_SCENARIOS.md` — skenario sintetis.
- `docs/HEMOSYS_SCREENING_RULES.md` — aturan non-kategori.
- `docs/AI_REASONING_SPECIFICATION.md` — batas AI.
- `kuesioner sirani 1.docx` — sumber pertanyaan.
- `src/features/screening/questionnaire.ts` — implementasi kuesioner 1.1.

Crosswalk ID worksheet ↔ register ada di §10. Log review yang dapat diisi
tenaga kesehatan ada di `CLINICAL_REVIEW_LOG.md`.

---

## 13. Finalisasi Telaah AI Evidence-Based (16 Desember 2026)

**Status:** telaah AI selesai untuk 34 ID; **tidak ada persetujuan tenaga kesehatan yang diberikan atau diasumsikan**. Bagian ini merupakan addendum terbaru dan tidak menghapus isi, alternatif, risiko, status administratif lama, maupun crosswalk CR pada §3–§12.

### 13.1 Arti status dan pemisahan keputusan

- `ACCEPT_WITH_LIMITS`, `REVISE`, `REJECT`, dan `DEFER` adalah **rekomendasi telaah AI**, bukan status klinis.
- Status tenaga kesehatan untuk seluruh ID saat addendum ini dibuat: `PENDING_CLINICAL_REVIEW`.
- Status klinis yang boleh dipakai setelah proses review: `PENDING_CLINICAL_REVIEW`, `CLINICIAN_APPROVED`, `CLINICIAN_REVISED`, `CLINICIAN_REJECTED`, `CLINICIAN_DEFERRED`.
- Tidak ada item yang berstatus `CLINICIAN_APPROVED`; tidak ada nama reviewer atau tanggal konsultasi yang diisi.
- Status administratif lama pada tabel keputusan dan crosswalk tetap merupakan snapshot Stage 6.2.4 terdahulu. Rekomendasi AI terbaru di bawah tidak mengubahnya menjadi keputusan klinis.

### 13.2 Register rekomendasi AI Stage 6.2.5 (historis) per ID

| ID | Rekomendasi telaah AI final | Alasan | Referensi evidence base | Batas penerapan | Ketidakpastian / keputusan yang masih diperlukan | Status tenaga kesehatan |
|---|---|---|---|---|---|---|
| A-01 | `ACCEPT_WITH_LIMITS` | Batas 12–15 adalah cakupan produk, bukan ambang biologis WHO. Pedoman Indonesia menargetkan skrining remaja putri usia 12 dan 15 serta kelas 7/10; itu konteks program, bukan pembatas biologis. | S1; S9; S10 | Jangan ekstrapolasi cutoff ke usia di luar cakupan; cutoff 12–14 dan 15 tahun nonpregnant hanya setelah syarat populasi jelas. | Kebijakan cakupan produk dan tata kelola pengguna di luar usia. | `PENDING_CLINICAL_REVIEW` |
| A-02 | `REVISE` | Responden di luar cakupan harus diberi status administratif `OUT_OF_SCOPE`/pesan di luar cakupan, bukan `insufficient_data` yang menyiratkan data kurang. | S1; S9; S10 | Jangan menghitung hasil klinis memakai cutoff yang tidak sesuai umur; jangan menafsirkan out-of-scope sebagai kondisi kesehatan. | Perlu pemilik produk menetapkan perilaku UX dan akses. | `PENDING_CLINICAL_REVIEW` |
| A-03 | `ACCEPT_WITH_LIMITS` | Cutoff WHO untuk perempuan nonpregnant 12–14 dan 15–65 adalah <120 g/L; kehamilan memakai cutoff trimester berbeda. Terapkan cutoff nonpregnant hanya pada kelompok yang kelayakannya memang telah ditetapkan secara sah; jangan mengasumsikan status responden. | S1; S10 | HEMOSYS tidak menanyakan status kehamilan; hasil nonpregnant tidak boleh dipresentasikan sebagai interpretasi universal bagi seluruh pengguna. | Bagaimana menangani kemungkinan kehamilan pada responden minor tanpa pengumpulan data sensitif tambahan. | `PENDING_CLINICAL_REVIEW` |
| A-04 | `REVISE` | Jangan menambah pertanyaan kehamilan ke SIRANI tanpa persetujuan pemilik instrumen. Pilihan kebijakan populasi, privasi, jalur konsultasi dan pembatasan interpretasi harus diputuskan sebelum penggunaan cutoff nonpregnant. | S1; S10; S13 | Tidak boleh menyimpulkan nonpregnant dari usia, status menstruasi, atau asumsi. Akses layanan dan privasi remaja perlu dijaga. | Keputusan pemilik instrumen, petugas perlindungan anak, dan tenaga kesehatan. | `PENDING_CLINICAL_REVIEW` |
| B-01 | `ACCEPT_WITH_LIMITS` | Konversi satuan matematis benar: g/dL × 10 = g/L; 12,0 g/dL setara 120 g/L. Validasi harus memastikan satuan sumber eksplisit dan konversi dilakukan tepat satu kali. | S1; S9 | Ini hanya konversi unit, bukan validasi hasil atau diagnosis. | Format sumber data, presisi desimal, dan pembulatan. | `PENDING_CLINICAL_REVIEW` |
| B-02 | `ACCEPT_WITH_LIMITS` | WHO 2024 menetapkan <120 g/L untuk perempuan nonpregnant usia 12–14 dan perempuan 15–65; ambang kehamilan berbeda (<110 trimester 1/3; <105 trimester 2). | S1; S9 | Cutoff dipakai hanya pada populasi yang sesuai; koreksi elevasi tempat tinggal dan merokok dapat relevan sesuai pedoman WHO. Jangan menganggap hasil kapiler setara vena. | Data tempat tinggal/elevasi, pajanan rokok, status kehamilan, sumber sampel dan alat. | `PENDING_CLINICAL_REVIEW` |
| B-03 | `ACCEPT_WITH_LIMITS` | WHO 2024 Table 3 menetapkan ringan 110–119, sedang 80–109, berat <80 g/L untuk perempuan 12–14 nonpregnant dan perempuan 15–65 nonpregnant; sejalan dengan Juknis Kemenkes 2023 pada angka g/dL. | S1; S9 | Severity hanya klasifikasi berdasarkan Hb; bukan diagnosis etiologi, triage otomatis, atau label kegawatdaruratan. | Wording aman, konteks klinis, metode pemeriksaan dan penyesuaian WHO. | `PENDING_CLINICAL_REVIEW` |
| B-04 | `REVISE` | Pisahkan validasi format/tipe angka, satuan yang diizinkan, rentang ukur alat yang tercantum pada manual, dan plausibilitas untuk meminta verifikasi. Tidak ada rentang universal lintas alat yang dapat ditetapkan dari sumber ini. | S1; S9; S12 | Jangan mengarang rentang biologis universal atau menganggap nilai di luar rentang sebagai nilai klinis; simpan nilai mentah dan sumber alat. | Manual alat, metode, satuan, aturan data entry dan prosedur konfirmasi. | `PENDING_CLINICAL_REVIEW` |
| B-05 | `ACCEPT_WITH_LIMITS` | Hb kosong, tidak diketahui, kedaluwarsa secara administratif, atau invalid tidak boleh ditafsirkan normal. Bedakan `not_available`, `invalid`, dan penanda kelengkapan data. | S1; S9 | `insufficient_data` adalah kualitas/kelengkapan data, bukan kategori kesehatan. Hb normal juga tidak menyingkirkan defisiensi besi. | Definisi teknis status data dan perilaku UI. | `PENDING_CLINICAL_REVIEW` |
| B-06 | `REVISE` | Tindak lanjut Hb tidak tersedia/invalid harus mengikuti program pemeriksaan yang berlaku, riwayat dan kondisi responden; jangan membuat aturan tes ulang otomatis untuk semua orang. | S9; S10; S3 | Arahkan ke layanan/petugas sesuai konteks; jangan menyatakan jadwal tes ulang individual tanpa penilaian klinis. | Kriteria rujukan/konsultasi dan kebijakan program setempat. | `PENDING_CLINICAL_REVIEW` |
| B-07 | `DEFER` | Tidak ditemukan dasar yang menetapkan 12 bulan sebagai masa berlaku klinis universal untuk hasil Hb individual. Simpan tanggal dan metode pemeriksaan serta tampilkan sebagai hasil historis tanpa menyebut masih valid/tidak valid menurut cutoff waktu arbitrer. | S1; S9; S12 | Frekuensi skrining program bukan masa berlaku klinis hasil seseorang. | Kebijakan klinis untuk penggunaan hasil lama dan bukti longitudinal yang relevan. | `PENDING_CLINICAL_REVIEW` |
| C-01 | `ACCEPT_WITH_LIMITS` | `insufficient_data` dipakai sebagai penanda kualitas/kelengkapan/kontradiksi data yang menghalangi interpretasi tertentu, bukan kategori kesehatan atau sinonim Hb normal/abnormal. | S1; S9 | Pisahkan status kualitas data dari temuan klinis; jangan menahan seluruh keluaran jika hanya satu field opsional yang kosong. | Definisi field wajib dan penanganan konflik jawaban oleh pemilik instrumen. | `PENDING_CLINICAL_REVIEW` |
| C-02 | `REVISE` | Hindari label “bebas anemia”, “normal”, atau “tidak berisiko”. Gunakan kalimat terbatas seperti “tidak ada pemicu spesifik yang teridentifikasi dari jawaban yang tersedia”. | S1; S3; S9 | Kuesioner tidak menyingkirkan anemia/defisiensi besi; Hb tidak tersedia berarti status Hb tidak dapat dinilai. | Bahasa akhir yang diuji pemahaman responden dan disetujui klinisi. | `PENDING_CLINICAL_REVIEW` |
| C-03 | `REVISE` | Gejala/faktor nutrisi/menstruasi hanya konteks keluhan dan alasan percakapan atau konsultasi; tidak tervalidasi sebagai prediktor anemia individual dan tidak boleh dijumlahkan menjadi skor arbitrer. | S3; S9; S10; S14 | Tidak menetapkan jumlah pemicu, bobot, atau ambang tanpa validasi instrumen pada populasi target. | Perlu validasi instrumen dan penilaian tenaga kesehatan. | `PENDING_CLINICAL_REVIEW` |
| C-04 | `REJECT` | Menolak anjuran tes Hb universal/otomatis semata-mata karena tidak ada Hb dalam 12 bulan terakhir. Kemenkes memiliki jalur skrining program untuk kelompok tertentu, tetapi itu bukan bukti masa berlaku 12 bulan atau kewajiban tes ulang semua responden HEMOSYS. | S9; S10 | Aplikasi dapat menyampaikan informasi akses pemeriksaan program tanpa membuat rekomendasi klinis personal otomatis. | Program daerah, riwayat skrining dan kriteria klinis individual. | `PENDING_CLINICAL_REVIEW` |
| C-05 | `ACCEPT_WITH_LIMITS` | Jika Hb sudah di bawah cutoff, jangan keluarkan `hb_test_recommended` sebagai tindakan utama. Pisahkan temuan Hb rendah dari tindakan tindak lanjut klinis; pemeriksaan konfirmasi dapat diputuskan tenaga kesehatan. | S1; S9; S12 | Jangan menunda evaluasi dengan menyuruh tes ulang otomatis; alat kapiler/vena bisa berbeda dan konfirmasi harus sesuai klinisi. | Nama status dan alur tindak lanjut harus disetujui klinisi. | `PENDING_CLINICAL_REVIEW` |
| C-06 | `ACCEPT_WITH_LIMITS` | Hb <80 g/L adalah kategori anemia berat menurut WHO untuk kelompok nonpregnant yang sesuai; Kemenkes 2023 juga memetakan Hb <8 g/dL ke rujukan lanjutan. | S1; S9 | Tidak identik dengan kegawatdaruratan pada semua keadaan; jangan menetapkan triage otomatis hanya dari angka tanpa protokol klinis. | Instruksi urgensi, akses rujukan dan red flags yang disahkan. | `PENDING_CLINICAL_REVIEW` |
| C-07 | `ACCEPT_WITH_LIMITS` | Jangan memaksakan satu urutan prioritas yang menghapus informasi. Pisahkan dimensi kualitas data, temuan Hb, keluhan/konteks, dan tindakan tindak lanjut; jika ada konflik, pertahankan semua penanda relevan. | S1; S9 | Tidak ada urutan status klinis universal yang divalidasi untuk kombinasi kategori rancangan HEMOSYS. | Model keluaran dan resolusi konflik harus disetujui tenaga kesehatan/pemilik produk. | `PENDING_CLINICAL_REVIEW` |
| D-01 | `REVISE` | Waktu/indikasi pemeriksaan Hb harus mengikuti program resmi dan kondisi responden; Juknis Kemenkes 2023 menyebut sasaran program tertentu (remaja putri usia 12 dan 15 yang belum diskrining, serta kelas 7/10 melalui UKS/M), bukan tes universal berbasis masa berlaku hasil 12 bulan. | S9; S10 | Jangan menggeneralisasi sasaran program menjadi mandat tes bagi semua pengguna HEMOSYS. | Kesesuaian dengan program lokal dan keputusan klinisi. | `PENDING_CLINICAL_REVIEW` |
| D-02 | `ACCEPT_WITH_LIMITS` | Konsultasi dapat disarankan bila keluhan mengganggu/berulang, ada laporan perdarahan menstruasi yang mengkhawatirkan, atau Hb di bawah cutoff; gunakan bahasa non-diagnostik dan jalur layanan yang tersedia. | S3; S9; S10; S14; S15 | Tidak menyimpulkan penyebab anemia atau memberi pengobatan; tingkat urgensi ditentukan protokol klinis. | Naskah pesan dan ambang eskalasi memerlukan persetujuan klinisi. | `PENDING_CLINICAL_REVIEW` |
| D-03 | `ACCEPT_WITH_LIMITS` | Hb <80 g/L (<8,0 g/dL) adalah anemia berat menurut WHO 2024 pada populasi yang sesuai; Juknis Kemenkes 2023 mengarahkan kasus berat ke rujukan tingkat lanjut. | S1; S9 | Severity bukan diagnosis penyebab dan bukan satu-satunya dasar menentukan emergensi; hasil perlu konteks/metode. | Pesan dan waktu tindak lanjut yang aman harus disetujui klinisi. | `PENDING_CLINICAL_REVIEW` |
| D-04 | `REVISE` | Pisahkan “perlu evaluasi klinis segera” dari “kondisi gawat darurat”. WHO severity table dan Juknis rujukan tidak menggantikan protokol kegawatdaruratan; jangan menambah red flags tanpa protokol sumber yang disahkan. | S1; S3; S9; S10 | Kuesioner tidak memuat red flags yang tervalidasi; jangan membuat algoritme triage dari gejala nonspesifik. | Protokol lokal/klinis, kontak layanan darurat, red flags dan penanggung jawab. | `PENDING_CLINICAL_REVIEW` |
| D-05 | `ACCEPT_WITH_LIMITS` | Informasi untuk remaja/orang tua harus netral, mudah dipahami, tidak menakut-nakuti, menjelaskan batas skrining dan pilihan tindak lanjut. Pemrosesan data anak perlu persetujuan orang tua/wali sesuai UU PDP; konseling kesehatan reproduksi remaja memperhatikan privasi/kerahasiaan. | S10; S11; S13 | Bedakan persetujuan pemrosesan data dari assent/partisipasi anak dan persetujuan layanan; minimisasi data, pembatasan tujuan, akses terbatas dan keamanan. | Perlu kebijakan privasi, peran wali, assent yang sesuai usia, retensi dan prosedur akses data. | `PENDING_CLINICAL_REVIEW` |
| E-01 | `ACCEPT_WITH_LIMITS` | Ditemukan dasar resmi yang lebih kuat: KMK HK.01.07/MENKES/2015/2023 Juknis Integrasi Pelayanan Kesehatan Primer memuat skrining anemia remaja dan program TTD; Permenkes 2/2025 mengatur upaya kesehatan reproduksi remaja; JDIH menyatakan Permenkes 88/2014 masih berlaku. | S8; S9; S10 | Sumber program bukan otomatis izin bagi aplikasi untuk meresepkan; cek pembaruan regulasi sebelum rilis. | Kesesuaian ruang lingkup, pemilik program, dan apakah aturan pelaksanaan terbaru mengubah ketentuan. | `PENDING_CLINICAL_REVIEW` |
| E-02 | `ACCEPT_WITH_LIMITS` | Juknis Kemenkes 2023 menyebut TTD untuk remaja putri SMP/SMA kelas 7–12; Permenkes 2/2025 menyebut suplementasi gizi pada remaja putri sesuai ketentuan. Sasaran program tidak sama dengan kriteria terapi individual. | S9; S10 | Tampilkan hanya sebagai edukasi program pencegahan yang relevan; jangan menganggap penerima program pasti anemia atau sebaliknya. | Implementasi program lokal, akses dan kelayakan individu. | `PENDING_CLINICAL_REVIEW` |
| E-03 | `ACCEPT_WITH_LIMITS` | Regimen pencegahan program dapat dijelaskan sebagai informasi: Juknis Kemenkes 2023 menyebut 1 tablet per minggu sepanjang tahun untuk siswi SMP/SMA kelas 7–12 dengan 60 mg besi elemental + 400 mcg asam folat. Ini berbeda dari regimen tata laksana anemia yang tercantum terpisah. | S9; S10 | Jangan tampilkan dosis terapi, jangan menyesuaikan dosis, jangan menganjurkan mulai/berhenti obat; ikuti petugas/program setempat. Sumber program tidak menjadikan AI pemberi resep. | Klinisi/pemilik program perlu menyetujui redaksi edukasi dan kecocokan produk TTD lokal. | `PENDING_CLINICAL_REVIEW` |
| E-04 | `REVISE` | Edukasi kepatuhan harus suportif dan tidak menyalahkan; Q16/Q17 hanya riwayat penerimaan dan perilaku yang dilaporkan. Jelaskan cara mengakses petugas/program bila ada efek samping atau kesulitan, tanpa mengubah regimen. | S3; S9; S10 | Jangan menilai kepatuhan sebagai penyebab anemia atau menginstruksikan perubahan konsumsi. | Konten edukasi, jalur pelaporan efek samping dan konseling. | `PENDING_CLINICAL_REVIEW` |
| E-05 | `ACCEPT_WITH_LIMITS` | Aplikasi dibatasi pada edukasi program pencegahan TTD dan arahan konsultasi. Pengobatan anemia, pilihan produk/dosis terapi, dan perubahan regimen merupakan ranah tenaga kesehatan. | S9; S10 | Jangan memberi resep atau rekomendasi pengobatan individual; pisahkan pencegahan populasi dari tata laksana pasien. | Daftar konten yang disetujui dan proses pemutakhiran pedoman. | `PENDING_CLINICAL_REVIEW` |
| F-01 | `ACCEPT_WITH_LIMITS` | Q7 tetap dicatat sebagai keluhan konsentrasi umum. Sumber WHO yang ditelaah mencantumkan lelah, pusing, sakit kepala dan sesak sebagai gejala umum nonspesifik, tetapi tidak menetapkan sulit konsentrasi sebagai indikator spesifik anemia. | S3; S9 | Jangan jadikan Q7 pemicu tunggal atau bukti anemia; boleh dipakai sebagai konteks kebutuhan dukungan/konsultasi. | Makna dan redaksi keluhan menurut responden. | `PENDING_CLINICAL_REVIEW` |
| F-02 | `ACCEPT_WITH_LIMITS` | Q14 mengukur keteraturan menstruasi, bukan volume atau durasi perdarahan. Ketidakteraturan dapat dicatat sebagai konteks untuk konsultasi, tetapi bukan ukuran kehilangan darah. | S3; S10; S14 | Tidak boleh mengubah jawaban menjadi diagnosis atau skor risiko anemia. | Interpretasi klinis gangguan menstruasi perlu asesmen terpisah. | `PENDING_CLINICAL_REVIEW` |
| F-03 | `ACCEPT_WITH_LIMITS` | Q15 hanya laporan subjektif bahwa darah lebih banyak/lebih lama dari biasanya; HMB didefinisikan berdampak pada kualitas hidup dan memerlukan asesmen. Jawaban Q15 dapat menjadi alasan konsultasi, bukan diagnosis HMB. | S3; S14; S15 | Jangan memberi label HMB/menoragia; bedakan konsultasi dengan pertolongan segera sesuai protokol yang disahkan. | Durasi, dampak, volume dan tanda ketidakstabilan tidak diukur Q15. | `PENDING_CLINICAL_REVIEW` |
| F-04 | `ACCEPT_WITH_LIMITS` | Q8–Q13 dapat dijelaskan secara deskriptif sebagai frekuensi yang dilaporkan; WHO mendukung makanan kaya besi, vitamin C dan efek teh/kopi/kalsium pada absorpsi, tetapi frekuensi kuesioner bukan ukuran asupan atau status besi. | S3; S9 | Tidak ada skor, bobot, atau ambang frekuensi risiko tanpa validasi; hindari inferensi sebab-akibat. | Validitas instrumen konsumsi dan pola makan populasi target. | `PENDING_CLINICAL_REVIEW` |
| F-05 | `REVISE` | BMI remaja harus dihitung dengan BMI-for-age WHO menurut umur dan jenis kelamin; LILA tidak dapat dijadikan indikator anemia dan belum ada cutoff LILA 12–15 yang diverifikasi untuk tujuan ini. | S4 | Jangan gunakan cutoff BMI dewasa atau LILA untuk memicu anemia; jika umur/jenis kelamin/tanggal ukur tidak lengkap, jangan interpretasikan z-score. | Referensi WHO 2007 dan metode perhitungan yang tervalidasi; status pengukuran Q20. | `PENDING_CLINICAL_REVIEW` |
| F-06 | `ACCEPT_WITH_LIMITS` | Q4–Q6 dapat dikelompokkan sebagai satu klaster keluhan fisik yang tumpang tindih; Q7 tetap keluhan terpisah yang tidak spesifik. Jangan menghitung gejala terkait sebagai bukti independen. | S3; S9 | Klaster hanya konteks percakapan/konsultasi, bukan skor atau bukti diagnosis. | Perlu uji pemahaman dan persetujuan klinisi atas penyajian klaster. | `PENDING_CLINICAL_REVIEW` |

### 13.3 Blocker Stage 6.3 setelah verifikasi tambahan

Temuan evidence terbaru memperbaiki sebagian kekurangan dokumentasi, tetapi **tidak menghapus kebutuhan keputusan klinis**.

| Area | ID | Hasil telaah AI | Blocker yang tersisa |
|---|---|---|---|
| Cakupan produk | A-01–A-02 | Usia 12–15 dapat dijelaskan sebagai batas produk; di luar cakupan harus dipisahkan dari kualitas data. | Pemilik produk/klinisi menetapkan alur out-of-scope. |
| Kehamilan dan cutoff | A-03–A-04; B-02 | WHO 2024 memisahkan cutoff nonpregnant dan kehamilan. | Kebijakan aman untuk kemungkinan kehamilan pada responden minor tanpa menambah item SIRANI tanpa izin. |
| Pengukuran Hb | B-01–B-06 | Konversi satuan dan keterbatasan sampel terverifikasi; tidak ada rentang universal lintas alat. | Manual alat, validasi input, metode sampel, penanganan Hb invalid/kosong. |
| Hb historis | B-07; D-01; C-04 | Tidak ada masa berlaku klinis universal 12 bulan; tes universal otomatis ditolak. | Kebijakan penggunaan hasil historis dan kesesuaian program skrining setempat. |
| Status dan bahasa hasil | C-01–C-07 | Kualitas data harus terpisah dari temuan Hb dan tindakan; hindari klaim bebas anemia. | Definisi final, model keluaran, prioritas konflik dan naskah hasil. |
| Konsultasi/rujukan | D-02–D-04; C-06 | Severity WHO dan alur rujukan Kemenkes bukan protokol emergensi lengkap. | Protokol rujukan, red flags, waktu tindak lanjut, jalur darurat lokal. |
| TTD | E-01–E-05 | Ditemukan sumber program resmi untuk pencegahan TTD; regimen terapi tetap di luar kewenangan aplikasi. | Persetujuan konten, verifikasi keberlakuan/pembaruan pedoman program, kesesuaian produk dan SOP daerah. |
| Pertanyaan/konteks | F-01–F-06 | Tidak ada dasar skor arbitrer; Q15 bukan diagnosis HMB; BMI-for-age perlu referensi yang benar. | Validasi interpretasi, referensi antropometri operasional dan wording edukasi. |
| Perlindungan anak | D-05 | UU PDP Pasal 25 dan Permenkes 2/2025 relevan. | Kebijakan privasi, persetujuan wali, assent sesuai usia, retensi, akses, keamanan dan kerahasiaan. |
| Persetujuan klinis | Semua 34 ID | Tidak ada bukti persetujuan tertulis. | Seluruh keputusan klinis tetap pending sampai review berwenang terdokumentasi. |

**Status Stage 6.3 pada snapshot 6.2.5: BLOCKED (historis).** Telaah AI atas 34 keputusan telah selesai, tetapi ini bukan gerbang persetujuan klinis. Stage 6.3.1 §14 menggantikan status perencanaan ini menjadi `PARTIALLY_READY_FOR_RULE_ENGINE_IMPLEMENTATION`; persetujuan klinis tetap belum ada. Regimen pencegahan program TTD hanya konteks edukasi program, bukan dosis terapi atau rekomendasi individual.

### 13.4 Catatan kehati-hatian interpretasi Hb

1. WHO 2024 merekomendasikan darah vena, penganalisis hematologi otomatis dan kendali mutu tinggi. Nilai kapiler dan vena bervariasi; WHO menyatakan besarnya variasi belum dapat dipastikan sehingga tidak ada faktor konversi universal kapiler-ke-vena.
2. Cantumkan sumber sampel (kapiler/vena), jenis alat, tanggal dan konteks pengukuran. Hasil POCT kapiler tidak boleh dianggap identik dengan hasil laboratorium vena.
3. WHO merekomendasikan penyesuaian Hb untuk elevasi tempat tinggal dan merokok. Penyesuaian elevasi WHO Table 4: 1–499 m = 0; 500–999 m = 4; 1000–1499 m = 8; 1500–1999 m = 11; 2000–2499 m = 14 g/L, dan seterusnya. WHO Table 5 memberi penyesuaian merokok 3/5/6 g/L menurut kategori jumlah rokok. Jangan menerapkan penyesuaian jika variabelnya tidak diketahui; jangan menambah pertanyaan sensitif tanpa review instrumen dan perlindungan anak.
4. Cutoff WHO 2024 adalah batas untuk definisi anemia, bukan diagnosis penyebab. Hb normal tidak menyingkirkan defisiensi besi atau penyebab keluhan lain.
5. Severity <80 g/L tidak otomatis berarti keadaan gawat darurat. Tindak lanjut klinis dan kegawatdaruratan memerlukan protokol tersendiri.

### 13.5 Crosswalk

Crosswalk ID worksheet ↔ CR register pada §10 dipertahankan tanpa perubahan. Seluruh 34 ID di §13.2 harus ditautkan ke ID CR yang sudah ada pada §10; tidak dibuat CR baru dan tidak ada CR yang dinyatakan selesai. Review log terbaru pada `CLINICAL_REVIEW_LOG.md` menggunakan ID yang sama.

---

## 14. Baseline Implementasi AI (Stage 6.3.1)

**Status:** baseline AI-proposed untuk implementasi; **bukan** persetujuan klinis.
Seluruh 34 ID tetap `PENDING_CLINICAL_REVIEW`. Bagian ini tidak menghapus §13;
§13.2 adalah riwayat telaah AI Stage 6.2.5, sedangkan §14 adalah disposition
final AI yang berlaku untuk perencanaan implementasi.

### 14.1 Model keluaran yang diusulkan

Model ini menggantikan satu kategori klinis tunggal. Semua field di bawah adalah
status struktural, bukan diagnosis.

| Field | Nilai yang diizinkan | Arti |
|---|---|---|
| `scope_status` | `in_scope`, `out_of_scope` | Cakupan produk (usia 12–15); `out_of_scope` bersifat administratif. |
| `data_status` | `ready`, `insufficient`, `contradictory_warning`, `not_assessed` | Kualitas/kelengkapan data; bukan kondisi kesehatan; `not_assessed` hanya untuk `out_of_scope`. |
| `screening_summary` | `insufficient_data`, `no_specific_findings`, `findings_reported`, `not_applicable` | Ringkasan non-diagnostik atas data yang dapat ditampilkan; `not_applicable` hanya untuk `out_of_scope`. |
| `hb_assessment` | `not_available`, `invalid`, `unverified`, `at_or_above_reference`, `below_reference_mild`, `below_reference_moderate`, `below_reference_severe`, `not_assessed` | Interpretasi Hb terpisah; hanya untuk Hb valid pada cakupan yang sesuai; `not_assessed` hanya untuk `out_of_scope`. |
| `pregnancy_status` | `not_assessed` | Kehamilan tidak dikumpulkan; jangan diasumsikan nonpregnant. |
| `findings` | daftar finding code | Temuan deskriptif dari kuesioner/Hb; kosong untuk `out_of_scope`. |
| `consistency_warnings` | daftar warning kanonis | Kontradiksi yang perlu klarifikasi; jangan menimpa jawaban asli; kosong untuk `out_of_scope`. |
| `follow_up` | `general_education`, `discuss_with_health_worker`, `clinical_assessment_recommended`, `not_applicable` | Tindak lanjut non-diagnostik; bukan triage darurat; `not_applicable` untuk `out_of_scope`. |

Batas model:

- `out_of_scope` tidak memiliki hasil klinis, memakai
  `not_assessed`/`not_applicable`, dan tidak boleh memakai cutoff Hb.
- `data_status=insufficient` hanya untuk pertanyaan wajib Q1–Q18 yang
  hilang/invalid; Q19/Q20 opsional tidak menghambat seluruh keluaran;
  Hb valid dan follow-up Hb tetap dihitung.
- `hb_assessment=not_available`, `invalid`, atau `unverified` tidak pernah
  ditampilkan sebagai normal.
- Tidak ada batas atas Hb klinis universal; nilai tiga digit g/dL (≥100,
  termasuk `120 g/dL`) dikarantina sebagai kemungkinan salah satuan.
- Kode warning kanonis: `menstruation_consistency_warning`,
  `ttd_consistency_warning`, `hb_consistency_warning`.
- `below_reference_*` hanya memakai WHO 2024 untuk perempuan nonpregnant usia
  12–14 dan 15 tahun; `pregnancy_status=not_assessed` wajib disertakan.
- Tidak ada `needs_attention`, `hb_test_recommended`, `urgent_evaluation`,
  `test_hb`, atau `urgent` dalam baseline ini.
- Tidak ada skor, bobot, diagnosis, dosis, jadwal TTD, atau protokol
  kegawatdaruratan.

### 14.2 Matriks keputusan implementasi

| ID | Usulan awal (ringkas) | Disposition AI | Keputusan operasional final AI | Alasan/evidence | Batas implementasi | Uji wajib | Status klinis |
|---|---|---|---|---|---|---|---|
| A-01 | Batasi 12–15 atau izinkan usia lain | `AI_APPROVED_WITH_LIMITATIONS` | Cakupan produk 12–15 inklusif; di luar cakupan `out_of_scope` | Batas produk, bukan ambang biologis; S1/S9/S10 | Jangan ekstrapolasi cutoff; tidak ada hasil klinis di luar cakupan | Usia 12/15 valid; 11/16 out-of-scope | `PENDING_CLINICAL_REVIEW` |
| A-02 | Luar cakupan ditolak/`insufficient_data`/dialihkan | `AI_REVISED` | Gunakan status administratif `out_of_scope`, bukan `insufficient_data` | Kualitas data berbeda dari cakupan; S1/S9/S10 | UX/alur di luar cakupan belum disetujui | Out-of-scope tidak menghasilkan Hb/follow-up klinis | `PENDING_CLINICAL_REVIEW` |
| A-03 | Kapan cutoff nonpregnant dipakai | `AI_APPROVED_WITH_LIMITATIONS` | `<120 g/L` hanya untuk perempuan nonpregnant 12–14/15 dengan `pregnancy_status=not_assessed` | S1/S10; cutoff kehamilan berbeda | Jangan mengasumsikan nonpregnant; jangan memberi diagnosis | Batas 120; kehamilan tidak dinilai | `PENDING_CLINICAL_REVIEW` |
| A-04 | Tambah pertanyaan kehamilan/klarifikasi/batasi populasi | `AI_REVISED` | Tidak menambah pertanyaan; catat `not_assessed` dan batasi interpretasi | Instrumen tidak boleh diubah; S1/S10/S13 | Kebijakan privasi/akses remaja belum disetujui | Tidak ada field kehamilan baru; caveat tampil | `PENDING_CLINICAL_REVIEW` |
| B-01 | Konversi g/dL ke g/L | `AI_APPROVED_FOR_IMPLEMENTATION` | Konversi tepat sekali `g/dL × 10 = g/L` | Matematis; S1/S9 | Hanya konversi satuan, bukan validasi hasil | 12.0 g/dL → 120 g/L; tidak dikonversi dua kali | `PENDING_CLINICAL_REVIEW` |
| B-02 | Cutoff Hb WHO | `AI_APPROVED_WITH_LIMITATIONS` | Validasi Hb hanya untuk in-scope, valid, nonpregnant; 120 g/L = at/above | S1/S9 | Tanpa penyesuaian elevasi/merokok/sampel | 120 at/above; 119 below; usia di luar cakupan ditolak | `PENDING_CLINICAL_REVIEW` |
| B-03 | Klasifikasi severity | `AI_APPROVED_WITH_LIMITATIONS` | Label deskriptif mild 110–119, moderate 80–109, severe <80 g/L | S1/S9 | Bukan diagnosis, urgensi, atau triage | Batas 119/110/109/80/79 | `PENDING_CLINICAL_REVIEW` |
| B-04 | Rentang format/nilai Hb | `AI_REVISED` | Validasi format/satuan; nilai tiga digit g/dL (≥100, termasuk 120) dikarantina sebagai kemungkinan salah satuan; tanpa batas atas klinis universal | Tidak ada rentang universal; S1/S9/S12 | Manual alat/prosedur belum tersedia | 120 g/dL ditolak; 25,1/50 g/dL tidak otomatis invalid; nilai mentah dipertahankan | `PENDING_CLINICAL_REVIEW` |
| B-05 | Hb kosong/invalid bukan normal | `AI_APPROVED_FOR_IMPLEMENTATION` | Bedakan `not_available`, `invalid`, `unverified`; jangan pernah normal | S1/S9 | Status data bukan status kesehatan | Semua keadaan Hb tidak valid tidak menghasilkan normal | `PENDING_CLINICAL_REVIEW` |
| B-06 | Tindakan Hb kosong/invalid | `AI_REVISED` | Edukasi/arahkan ke petugas sesuai program; tanpa tes ulang otomatis | S3/S9/S10 | Kriteria rujukan individual belum disetujui | Missing/invalid tidak memunculkan tes otomatis | `PENDING_CLINICAL_REVIEW` |
| B-07 | Batas waktu Hb relevan | `AI_DEFERRED` | Simpan/tampilkan tanggal sebagai konteks historis; tanpa cutoff 6/12 bulan | Tidak ada masa berlaku universal; S1/S9/S12 | Kebijakan hasil lama belum ada | Tanggal tampil; tidak ada `expired` | `PENDING_CLINICAL_REVIEW` |
| C-01 | Definisi `insufficient_data` | `AI_APPROVED_WITH_LIMITATIONS` | `data_status` terpisah; Q1–Q18 wajib, Q19/Q20 opsional, kontradiksi = warning | Validasi instrumen; S1/S9 | Definisi field wajib belum disahkan pemilik | Q19 kosong tetap dapat diproses; Q1 kosong insufficient | `PENDING_CLINICAL_REVIEW` |
| C-02 | Definisi `no_specific_findings` | `AI_REVISED` | Ringkasan “tidak ada temuan spesifik”, bukan sehat/normal/bebas anemia | S1/S3/S9 | Kuesioner tidak menyingkirkan anemia | Wording tidak memuat klaim bebas anemia | `PENDING_CLINICAL_REVIEW` |
| C-03 | Definisi `needs_attention` | `AI_REVISED` | Hapus kategori tunggal; tampilkan findings dan follow-up terpisah | S3/S9/S10/S14 | Tidak ada skor/jumlah gejala tervalidasi | Tidak ada `needs_attention`; Q4–Q6 satu klaster | `PENDING_CLINICAL_REVIEW` |
| C-04 | `hb_test_recommended` bila belum ada Hb | `AI_REJECTED` | Tolak anjuran tes universal/otomatis karena tidak ada Hb 12 bulan | S9/S10; tidak ada dasar universal | Informasi akses program boleh, tanpa rekomendasi personal | Output tidak memuat `hb_test_recommended`/tes otomatis | `PENDING_CLINICAL_REVIEW` |
| C-05 | `hb_test_recommended` bila Hb rendah | `AI_REVISED` | Hb rendah ditampilkan sebagai temuan; follow-up diskusi/klinis, bukan tes ulang | S1/S9/S12 | Konfirmasi ditentukan tenaga kesehatan | Hb 115/95 tidak memunculkan tes ulang | `PENDING_CLINICAL_REVIEW` |
| C-06 | Pemicu `urgent_evaluation` | `AI_REJECTED` | Tolak klasifikasi urgent otomatis; severe tetap temuan deskriptif | S1/S9; bukan protokol kegawatan | Tidak ada red flags/protokol darurat | Output tidak memuat `urgent_evaluation` | `PENDING_CLINICAL_REVIEW` |
| C-07 | Urutan prioritas status | `AI_REVISED` | Pertahankan keluaran multidimensi; jangan satu urutan yang menghapus informasi | S1/S9; tidak ada prioritas tervalidasi | Resolusi konflik belum disetujui | Semua field relevan tetap muncul | `PENDING_CLINICAL_REVIEW` |
| D-01 | Kapan menyarankan tes Hb | `AI_DEFERRED` | Tidak ada trigger tes Hb personal; ikuti program/klinisi | S9/S10 | Program lokal belum tersedia | Tidak ada rekomendasi tes personal | `PENDING_CLINICAL_REVIEW` |
| D-02 | Kapan konsultasi | `AI_APPROVED_WITH_LIMITATIONS` | Diskusi bila Q4–Q6 `Sering`, Q15 `Ya`, atau Hb below reference | S3/S9/S10/S14/S15 | Tanpa diagnosis/urgensi; bukan diet-only/Q7-only | Tiap pemicu menghasilkan `discuss_with_health_worker` | `PENDING_CLINICAL_REVIEW` |
| D-03 | Arti Hb <80 g/L | `AI_APPROVED_WITH_LIMITATIONS` | Severe + `clinical_assessment_recommended`; bukan gawat darurat | S1/S9 | Pesan/waktu tindak lanjut belum disetujui | <80 menghasilkan assessment; bukan `urgent` | `PENDING_CLINICAL_REVIEW` |
| D-04 | Evaluasi segera vs gawat darurat | `AI_REVISED` | Tidak ada klasifikasi emergency/red flag dari data ini | S1/S3/S9/S10 | Kuesioner tanpa red flags; protokol belum ada | Tidak ada output emergency/urgent | `PENDING_CLINICAL_REVIEW` |
| D-05 | Informasi remaja/orang tua | `AI_APPROVED_WITH_LIMITATIONS` | Disclaimer, privasi, consent/assent generik; bahasa non-diagnostik | S10/S11/S13 | Kebijakan privasi/retensi belum disetujui | Disclaimer tampil; tidak ada klaim diagnosis | `PENDING_CLINICAL_REVIEW` |
| E-01 | Pedoman TTD Indonesia | `AI_DEFERRED` | Jangan memakai dosis/jadwal; hanya konteks program S9/S10 | S8/S9/S10 | Teks resmi/keberlakuan belum lengkap | Tidak ada dosis/jadwal | `PENDING_CLINICAL_REVIEW` |
| E-02 | Kelompok sasaran TTD | `AI_APPROVED_WITH_LIMITATIONS` | Informasi program pencegahan, bukan kelayakan/terapi individual | S9/S10 | Program lokal belum disetujui | Tidak ada klaim eligible/anemia | `PENDING_CLINICAL_REVIEW` |
| E-03 | Dosis/jadwal TTD | `AI_REVISED` | Hapus angka dosis/jadwal dari keluaran; edukasi program + arahkan petugas | S9/S10 | Bukan resep; regimen terapi di luar kewenangan | Tidak ada angka dosis/jadwal | `PENDING_CLINICAL_REVIEW` |
| E-04 | Edukasi kepatuhan TTD | `AI_APPROVED_WITH_LIMITATIONS` | Dukungan suportif; tanpa menyalahkan/mengubah regimen | S3/S9/S10 | Jalur efek samping belum disetujui | Q17 gap tidak menjadi diagnosis/penyebab | `PENDING_CLINICAL_REVIEW` |
| E-05 | Batas rekomendasi TTD | `AI_APPROVED_WITH_LIMITATIONS` | Hanya edukasi/arahan konsultasi; bukan pengobatan | S9/S10 | Katalog TTD approved belum ada | Output tidak memuat resep/terapi | `PENDING_CLINICAL_REVIEW` |
| F-01 | Q7 sulit konsentrasi | `AI_APPROVED_WITH_LIMITATIONS` | Finding umum; bukan pemicu status/follow-up tunggal | S3/S9 | Tidak disebut gejala anemia spesifik | Q7 saja tetap `general_education` | `PENDING_CLINICAL_REVIEW` |
| F-02 | Q14 menstruasi tidak teratur | `AI_APPROVED_WITH_LIMITATIONS` | Finding deskriptif; bukan diagnosis/skor | S3/S10/S14 | Bukan ukuran kehilangan darah | Q14 saja tidak memicu follow-up | `PENDING_CLINICAL_REVIEW` |
| F-03 | Q15 darah lebih banyak/lama | `AI_APPROVED_WITH_LIMITATIONS` | Finding + diskusi; jangan label HMB/menoragia | S3/S14/S15 | Tidak mengukur volume/dampak | Q15 `Ya` menghasilkan diskusi, bukan HMB | `PENDING_CLINICAL_REVIEW` |
| F-04 | Ambang frekuensi Q8–Q13 | `AI_APPROVED_WITH_LIMITATIONS` | Tampilkan frekuensi deskriptif; tanpa skor/ambang risiko | S3/S9 | Bukan asupan aktual/status besi | Tidak ada skor diet/ambang kombinasi | `PENDING_CLINICAL_REVIEW` |
| F-05 | Q20 LILA/antropometri | `AI_REVISED` | Simpan data mentah; tanpa kategori BMI/LILA untuk anemia | S4; LILA belum tervalidasi | Referensi BMI-for-age belum diimplementasikan | Data mentah tidak memicu kategori anemia | `PENDING_CLINICAL_REVIEW` |
| F-06 | Klaster gejala | `AI_APPROVED_WITH_LIMITATIONS` | Satu klaster Q4–Q6; Q7 terpisah; tanpa double counting | S3/S9 | Klaster hanya konteks | Q4+Q5 satu klaster; Q7 tidak digabung | `PENDING_CLINICAL_REVIEW` |

### 14.3 Rekap disposition

| Disposition AI | Jumlah | ID |
|---|---:|---|
| `AI_APPROVED_FOR_IMPLEMENTATION` | 2 | B-01, B-05 |
| `AI_APPROVED_WITH_LIMITATIONS` | 16 | A-01, A-03, B-02, B-03, C-01, D-02, D-03, D-05, E-02, E-04, E-05, F-01, F-02, F-03, F-04, F-06 |
| `AI_REVISED` | 11 | A-02, A-04, B-04, B-06, C-02, C-03, C-05, C-07, D-04, E-03, F-05 |
| `AI_REJECTED` | 2 | C-04, C-06 |
| `AI_DEFERRED` | 3 | B-07, D-01, E-01 |
| **Total** | **34** |  |

Catatan: `AI_REJECTED` berarti elemen yang diusulkan tidak diimplementasikan,
bukan menolak seluruh topik klinisnya. `AI_DEFERRED` berarti keputusan belum
dapat dioperasionalkan tanpa bukti/kebijakan tambahan.

### 14.4 Status akhir Stage 6.3.1

**Status:** `PARTIALLY_READY_FOR_RULE_ENGINE_IMPLEMENTATION`.

Yang siap untuk perencanaan implementasi: konversi/penanganan Hb, temuan
deskriptif, pemisahan kualitas data, status administratif luar cakupan, dan
follow-up non-diagnostik. Yang belum boleh diimplementasikan: diagnosis,
kategori risiko tunggal, anjuran tes Hb otomatis, klasifikasi urgent/emergency,
dosis/jadwal TTD, interpretasi kehamilan, penyesuaian elevasi/merokok, dan
kategori antropometri.

Tidak ada persetujuan klinis dalam dokumen ini. Seluruh 34 ID tetap
`PENDING_CLINICAL_REVIEW`; tidak ada `CLINICIAN_APPROVED`.
