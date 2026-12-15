# HEMOSYS — Screening Relationship Matrix

**Versi:** 1.0-draft  
**Acuan instrumen:** `kuesioner sirani 1.docx` (20 pertanyaan).  
**Status:** desain analitis; bukan aturan final dan bukan diagnosis.

## 1. Cara Membaca

- **Kepastian:** Tinggi = didukung sumber resmi; Sedang = inferensi wajar dari
  sumber; Rendah = usulan pengembang yang perlu tinjauan.
- **Layak otomatis:** `Ya` bila relasi dapat diekspresikan sebagai kondisi
  eksplisit dan aman; `Konteks AI` bila hanya boleh menjadi bahan penjelasan.
- **Double counting:** jangan menghitung dua jawaban dalam klaster gejala yang
  sama sebagai dua bukti independen.

## 2. Matriks Relasi

| ID | Pertanyaan | Kombinasi relevan | Temuan yang mungkin | Dasar ilmiah | Kepastian | Keterbatasan | Layak otomatis |
|---|---|---|---|---|---|---|---|
| REL-01 | Q4–Q7 × Q14–Q15 | ≥1 keluhan `Sering` + Q15 `Ya` (lebih banyak/lama) | Keluhan disertai perdarahan menstruasi lebih berat | Gejala anemia tidak spesifik + perdarahan menstruasi sebagai penyebab (S3, S5) | Sedang | Q15 subjektif; bukan ukuran volume; keluhan tidak spesifik | Konteks AI + aturan prioritas |
| REL-02 | Q4 × Q5 | Keduanya `Sering` | Keluhan kelelahan/kelemahan digabung sebagai satu klaster | Gejala anemia saling tumpang tindih (S3) | Sedang | Double counting; bukan dua bukti independen | Konteks AI (bukan penambah bobot) |
| REL-03 | Q4–Q7 internal | ≥2 dari Q4–Q7 `Sering` | Beban keluhan subjektif lebih besar | Gejala tidak spesifik (S3) | Sedang | Tidak menunjukkan penyebab; risiko false positive | Ya (sebagai sinyal, bukan diagnosis) |
| REL-04 | Q4–Q7 × Q18–Q19 | Keluhan + Q19 Hb valid | Keluhan dengan data objektif | Hb adalah bukti objektif; gejala tidak spesifik (S3) | Tinggi | Interpretasi Hb butuh cutoff & konteks | Ya (pisahkan status Hb) |
| REL-05 | Q2 × Q3 × Q14/Q15 | Q2 `Belum` tetapi Q3 usia / Q14/Q15 `Ya`/`Tidak` | Inkonsistensi menstruasi | Logika instrumen | Tinggi | Bukan temuan klinis; perlu klarifikasi | Ya (konsistensi) |
| REL-06 | Q2 `Belum` × Q14/Q15 | Q2 `Belum` + Q14/Q15 `Ya/Tidak` | Jawaban tidak relevan | Logika instrumen | Tinggi | Jangan menilai menstruasi | Ya (nonaktifkan interpretasi) |
| REL-07 | Q8–Q10 | Kombinasi frekuensi rendah protein hewani, sayur, buah | Pola makan kurang mendukung asupan besi/vitamin C | Sumber besi + vitamin C membantu absorpsi (S3) | Sedang | Frekuensi bukan asupan aktual | Ya (faktor risiko nutrisi) |
| REL-08 | Q8 + Q13 | Protein hewani jarang + teh/kopi sering saat makan | Kombinasi asupan besi rendah dan penghambat absorpsi | S3: teh/kopi menghambat absorpsi | Sedang | Tidak mengukur jumlah/dosis | Ya (faktor risiko) |
| REL-09 | Q11 × Q12 | Sering melewatkan makan + membatasi makan berlebihan | Pola makan berisiko defisiensi | Asupan tidak adekuat (S3) | Sedang | Tidak menetapkan gangguan makan | Konteks AI + aturan perhatian |
| REL-10 | Q12 × Q20 | Pembatasan makan + IMT rendah | Kemungkinan kekurangan asupan; bukan anemia | Nutrisi dan pertumbuhan (S3, S4) | Rendah | IMT bukan bukti anemia | Konteks AI (butuh review) |
| REL-11 | Q14 × Q15 | Q14 `Tidak` + Q15 `Ya` | Menstruasi tidak teratur disertai perdarahan lebih berat | Kehilangan darah menstruasi (S3, S5) | Sedang | Subjektif; bukan diagnosis menoragia | Ya (faktor risiko) |
| REL-12 | Q15 × Q19 | Q15 `Ya` + Hb < ambang | Perdarahan lebih berat dengan Hb di bawah cutoff | Kehilangan darah + bukti objektif (S2, S3) | Tinggi | Perlu faktor penyesuaian; bukan diagnosis | Ya (status Hb terpisah) |
| REL-13 | Q16 × Q17 | Q16 `Ya` + Q17 `Tidak pernah diminum`/`Belum pernah menerima` | Inkonsistensi/ gap kepatuhan TTD | Logika instrumen; program TTD | Tinggi | Konsistensi, bukan anemia | Ya (warning konsistensi) |
| REL-14 | Q16 `Tidak/Tidak ingat` × Q17 | Q16 bukan `Ya` + Q17 `Selalu/rutin` | Inkonsistensi | Logika instrumen | Tinggi | Perlu klarifikasi | Ya (warning) |
| REL-15 | Q18 × Q19 | Q18 `Tidak`/`Tidak ingat` tetapi Q19 terisi | Hasil Hb tidak terkonfirmasi | Logika instrumen | Tinggi | Jangan interpretasi sebagai hasil pasti | Ya (warning/keterbatasan) |
| REL-16 | Q18 = `Ya` × Q19 kosong | Pernah periksa tetapi hasil tidak ada | Hb tidak diketahui | Logika instrumen | Tinggi | Jangan anggap normal | Ya (status Hb unknown) |
| REL-17 | Q1 × Q19 | Usia + cutoff Hb | Penentuan cutoff sesuai usia | WHO (S1, S2) | Tinggi | Perlu pedoman/faktor penyesuaian | Ya (validasi) |
| REL-18 | Q1 × Q20 | Usia + BB/TB | IMT menurut umur/jenis kelamin | WHO BMI-for-age (S4) | Tinggi | Bukan bukti anemia | Ya (klasifikasi antropometri) |
| REL-19 | Q2/Q3 × Q19 | Belum menstruasi + tafsir Hb | Konteks fisiologis | WHO (S1, S3) | Sedang | Cutoff tetap menurut usia/jenis kelamin | Konteks AI |
| REL-20 | Q4–Q7 × Q11–Q13 | Keluhan + pola makan kurang | Beban faktor risiko gabungan | Gejala tidak spesifik + nutrisi (S3) | Sedang | Tidak dapat menetapkan penyebab | Ya (prioritas perhatian) |
| REL-21 | Q4–Q7 × Q20 | Keluhan + IMT ekstrem | Perlu perhatian gizi/pertumbuhan | S3, S4 | Rendah | IMT tidak membuktikan anemia | Konteks AI (review) |
| REL-22 | Q4–Q7 × Q15 × Q18–Q19 | Keluhan + perdarahan lebih berat + Hb valid | Kombinasi gejala, faktor menstruasi, bukti objektif | S2, S3, S5 | Tinggi | Wording/urrnsi perlu persetujuan | Ya (prioritas tinggi) |

## 3. Catatan Double Counting
- Q4 (lelah) dan Q5 (lemah) digabung sebagai satu klaster keluhan.
- Q6 (pusing/sakit kepala) dan Q7 (konsentrasi) adalah keluhan kognitif/neurologis
  yang tumpang tindih; tidak menambah “bobot” terpisah.
- Q9 (sayur) dan Q10 (buah) tidak sama dengan status besi; buah relevan untuk
  vitamin C, bukan sumber besi utama.
- Q16 dan Q17 mengukur hal berbeda (penerimaan vs kepatuhan); jangan
  memperlakukannya sebagai dua faktor independen tanpa klarifikasi.

## 4. Relasi yang Hanya Boleh Menjadi Konteks AI
- Hubungan keluhan subjektif dengan kemungkinan anemia.
- Hubungan IMT/LILA dengan anemia.
- Hubungan keteraturan menstruasi dengan status besi tanpa Hb.
- Klaster gejala ganda yang tidak spesifik.

## 5. Relasi yang Belum Dapat Diotomatiskan
- Triage darurat tanpa pertanyaan tanda bahaya eksplisit.
- Interpretasi perdarahan menstruasi “berat” tanpa instrumen tervalidasi.
- Jadwal/dosis TTD tanpa pedoman yang disetujui.