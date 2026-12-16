# HEMOSYS — AI Reasoning Specification

**Versi:** 1.3-draft (Stage 6.3.3 — safety and contract hardening)  
**Provider rencana:** TokenHarbor (OpenAI-compatible) melalui backend.  
**Basis fondasi:** `functions/api/ai/_lib` (Stage 6.1).  
**Status:** desain; belum ada endpoint/provider yang diaktifkan. Baseline ini
bukan persetujuan klinis; seluruh 34 keputusan tetap `PENDING_CLINICAL_REVIEW`.

**Stage 6.3.1:** enum `screening_status`/`urgency` lama tidak dipakai. LLM hanya
menjelaskan field yang sudah ditentukan rule engine. `hb_test_recommended`,
`urgent_evaluation`, `needs_attention`, `test_hb`, dan `urgent` dilarang.
`OUT_OF_SCOPE` adalah status administratif, bukan hasil klinis.

**Stage 6.3.3:** `out_of_scope` memakai `not_assessed`/`not_applicable` dan tidak
boleh mendapat narasi klinis, Hb, atau rekomendasi. Validasi Hb tidak memakai
batas atas klinis universal; `120 g/dL` adalah masalah kualitas data/satuan,
bukan hasil Hb. LLM tidak boleh menormalisasi Hb invalid/tidak valid dan tidak
boleh menghapus Hb valid atau follow-up Hb hanya karena
`data_status=insufficient`.

## 1. Pembagian Tugas

| Komponen | Tanggung jawab | Tidak boleh |
|---|---|---|
| Rule engine | Menentukan `scope_status`, `data_status`, `screening_summary`, `hb_assessment`, `pregnancy_status`, findings, warnings, `follow_up` | Memberi diagnosis/dosis; memanggil LLM |
| LLM | Menjelaskan temuan tersebut dengan bahasa remaja dan menyampaikan ketidakpastian | Menambah/mengubah temuan; menentukan status; mengarang Hb/sumber |
| Backend validator | Memvalidasi schema, enum, finding code, katalog, disclaimer | Menerima output invalid |
| Database | Menyimpan hasil rule engine dan penjelasan berversi | Menyimpan data berlebih |

## 2. Input ke LLM (Minimum)

- `scope_status`, `data_status`, `screening_summary`, `hb_assessment`,
  `pregnancy_status`;
- daftar `findings` (code + description) dari rule engine;
- `consistency_warnings`;
- `follow_up`;
- age band opsional untuk gaya bahasa, hanya untuk cakupan yang sah;
- katalog rekomendasi/edukasi yang disetujui (bila ada).

Tidak dikirim: nama, email, nomor telepon, userId, token, jawaban mentah
lengkap, tanggal lahir, atau identitas langsung. Nilai Hb mentah tidak dikirim;
hanya `hb_assessment` terstruktur.

## 3. Kontrak Output Terstruktur

```json
{
  "scope_status": "in_scope | out_of_scope",
  "data_status": "ready | insufficient | contradictory_warning | not_assessed",
  "screening_summary": "insufficient_data | no_specific_findings | findings_reported | not_applicable",
  "hb_assessment": "not_available | invalid | unverified | at_or_above_reference | below_reference_mild | below_reference_moderate | below_reference_severe | not_assessed",
  "pregnancy_status": "not_assessed",
  "key_findings": [
    { "finding_code": "string", "explanation": "string" }
  ],
  "supporting_answers": [
    { "question_number": 1, "answer_code": "string" }
  ],
  "reasoning": "string",
  "missing_information": ["string"],
  "limitations": ["string"],
  "recommendations": [
    { "recommendation_id": "string", "text": "string" }
  ],
  "follow_up": "general_education | discuss_with_health_worker | clinical_assessment_recommended | not_applicable",
  "sources": ["string"],
  "disclaimer": "Hasil ini merupakan skrining awal, bukan diagnosis."
}
```

Aturan validasi backend:

- Semua field enum harus persis sama dengan hasil rule engine; LLM tidak boleh
  mengubahnya.
- `key_findings` hanya boleh berisi `finding_code` dari input, tepat satu kali.
- `supporting_answers` hanya nomor pertanyaan yang mendukung.
- `recommendations` hanya memakai ID katalog yang disetujui.
- `sources` hanya sumber yang tersedia di katalog HEMOSYS.
- `disclaimer` wajib persis teks server-side.
- `pregnancy_status` wajib `not_assessed`.
- `scope_status=out_of_scope` wajib memakai `data_status=not_assessed`,
  `screening_summary=not_applicable`, `hb_assessment=not_assessed`,
  `follow_up=not_applicable`, findings/warnings kosong, dan tidak boleh disertai
  narasi klinis, Hb, atau rekomendasi.
- `data_status=insufficient` tidak boleh menghasilkan diagnosis. Status ini juga
  tidak boleh menghapus `hb_assessment` valid atau follow-up Hb
  (`discuss_with_health_worker`/`clinical_assessment_recommended`) yang sudah
  ditentukan rule engine.
- `hb_assessment=invalid` tidak boleh dijelaskan sebagai normal atau hasil Hb;
  `120 g/dL` adalah kemungkinan kesalahan satuan.
- Kode warning kanonis: `menstruation_consistency_warning`,
  `ttd_consistency_warning`, `hb_consistency_warning`.
- Output invalid → fallback, bukan ditampilkan.
- Legacy `needs_attention`, `hb_test_recommended`, `urgent_evaluation`,
  `test_hb`, dan `urgent` ditolak validator.

## 4. Gaya Bahasa

- Bahasa Indonesia sederhana, empatik, tidak menakut-nakuti.
- Sesuai remaja 12–15 tahun hanya untuk cakupan yang disetujui.
- Responden `out_of_scope` hanya menerima pesan administratif.
- Membedakan fakta, kemungkinan, dan ketidakpastian.
- Tidak menyatakan “kamu anemia”, “kamu tidak anemia”, “normal”, “sehat”,
  “bebas anemia”, atau “tidak berisiko”.
- `below_reference_severe` adalah anemia berat secara deskriptif, bukan
  kegawatdaruratan otomatis.

## 5. Guardrails

LLM dilarang:

- mendiagnosis atau menyingkirkan anemia;
- mengubah/menambah/menghapus finding atau enum;
- menentukan/mengubah follow-up;
- mengarang nilai Hb, tanggal, sumber, atau hasil laboratorium;
- memberi dosis/jadwal TTD atau mengubah regimen;
- menganggap keluhan/pola makan/Q15 sebagai bukti diagnosis;
- menganggap jawaban kosong sebagai negatif;
- membuat klasifikasi urgent/emergency;
- menunda pertolongan medis untuk tanda bahaya.

Jika input tidak lengkap/kontradiktif, LLM menyatakan keterbatasan dan tidak
menarik kesimpulan klinis.

## 6. Traceability

Setiap kalimat penjelasan harus dapat ditelusuri ke:

1. `finding_code`/`supporting_answers` dari rule engine;
2. `rule_id` pada `SCREENING_RULES_SPECIFICATION.md`;
3. `recommendation_id` pada `SCREENING_RECOMMENDATION_CATALOG.md`;
4. sumber pada `CLINICAL_EVIDENCE_BASE.md`.

## 7. Prompt (Kerangka)

Gunakan `AI_INTEGRATION.md` §5 sebagai dasar. Tambahan:

- sebutkan model keluaran yang sudah ditentukan dan jangan diubah;
- sebutkan daftar finding dan larangan menambah;
- nyatakan bahwa data tidak lengkap/kontradiktif harus disampaikan;
- larang dosis, diagnosis, tes ulang otomatis, dan urgent/emergency;
- keluarkan JSON sesuai schema dan tidak ada teks di luar JSON.

## 8. Fallback

- Timeout/4xx/5xx/output invalid → status `fallback`.
- Fallback menampilkan temuan rule engine + teks edukasi yang disetujui,
  bukan teks bebas.
- Skrining tetap tersedia tanpa AI.
- Simpan `provider`, `model_id`, `prompt_version`, `status`, `created_at`;
  jangan simpan prompt berisi data kesehatan.

## 9. Kesesuaian Stage 6.1

Fondasi `functions/api/ai/_lib` sudah mendukung validasi input ketat, penolakan
identitas, validasi output, finding scope, allowlist rekomendasi/edukasi,
disclaimer, dan timeout/error provider. Yang belum: adapter HTTP, endpoint,
autentikasi/ownership, katalog rekomendasi approved, dan penerapan model keluaran
Stage 6.3.1.

## 10. Status

- Kontrak output: `DEVELOPER_PROPOSED`; baseline AI-proposed.
- Endpoint/provider: `NOT_IMPLEMENTED`.
- Validator enum/finding: perlu diperbarui untuk enum administratif
  `not_assessed`/`not_applicable` dan tiga kode warning kanonis.
- Semantic guardrail (diagnosis/dosis/urgent): perlu evaluator setelah wording
  approved.
- Seluruh 34 keputusan klinis `PENDING_CLINICAL_REVIEW`; tidak ada
  `CLINICIAN_APPROVED`.
- Batas atas Hb: tidak ada ambang klinis universal; penjaga satuan ≥100 g/dL
  bersifat sementara dan `PENDING_CLINICAL_REVIEW`.
