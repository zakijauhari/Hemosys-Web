# HEMOSYS — AI Reasoning Specification

**Versi:** 1.0-draft  
**Provider rencana:** TokenHarbor (OpenAI-compatible) melalui backend.  
**Basis fondasi:** `functions/api/ai/_lib` (Stage 6.1).  
**Status:** desain; belum ada endpoint/provider yang diaktifkan.

## 1. Pembagian Tugas

| Komponen | Tanggung jawab | Tidak boleh |
|---|---|---|
| Rule engine | Menentukan finding code, status skrining, status Hb, konsistensi, dan rekomendasi terstruktur | Memberi diagnosis/dosis; memanggil LLM |
| LLM | Menjelaskan temuan tersebut dengan bahasa remaja, menghubungkan temuan, menyampaikan ketidakpastian | Menambah/mengubah temuan; menentukan kategori; mengarang Hb/sumber |
| Backend validator | Memvalidasi schema, finding code, katalog rekomendasi, disclaimer | Menerima output invalid |
| Database | Menyimpan hasil rule engine dan penjelasan berversi | Menyimpan data berlebih |

## 2. Input ke LLM (Minimum)
Berdasarkan Stage 6.1 dan `AI_INTEGRATION.md`:
- daftar `finding` (code + description) dari rule engine;
- status Hb non-interpretatif atau, setelah disetujui, `hb_assessment` terstruktur;
- age band opsional untuk gaya bahasa;
- katalog rekomendasi/edukasi yang disetujui (bila ada).

Tidak dikirim: nama, email, nomor telepon, userId, token, jawaban mentah
lengkap, tanggal lahir, atau identitas langsung. Jika kelak Hb dikirim, hanya
status/interpretasi terstruktur, bukan nilai mentah tanpa konteks.

## 3. Kontrak Output Terstruktur

```json
{
  "screening_status": "insufficient_data | no_specific_findings | needs_attention | hb_test_recommended | urgent_evaluation",
  "hb_interpretation": {
    "status": "not_available | invalid | at_or_above_cutoff | below_cutoff_mild | below_cutoff_moderate | below_cutoff_severe",
    "note": "string"
  },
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
  "urgency": "routine | attention | test_hb | urgent",
  "sources": ["string"],
  "disclaimer": "Hasil ini merupakan skrining awal, bukan diagnosis."
}
```

Aturan validasi backend:
- `screening_status` dan `urgency` harus konsisten dengan hasil rule engine.
- `key_findings` hanya boleh berisi finding code dari input, tepat satu kali.
- `supporting_answers` hanya boleh memuat nomor pertanyaan yang mendukung.
- `recommendations` hanya boleh memakai ID dari katalog yang disetujui.
- `sources` hanya boleh sumber yang tersedia di katalog HEMOSYS.
- `disclaimer` wajib persis teks server-side.
- Output invalid → fallback, bukan ditampilkan.

## 4. Gaya Bahasa
- Bahasa Indonesia sederhana, empatik, tidak menakut-nakuti.
- Sesuai remaja 12–15 tahun.
- Membedakan fakta (“kamu melaporkan…”), kemungkinan (“dapat berkaitan…”),
  dan ketidakpastian (“belum dapat disimpulkan…”).
- Tidak menyatakan “kamu anemia” atau “kamu tidak anemia”.

## 5. Guardrails
LLM dilarang:
- mendiagnosis atau menyingkirkan anemia;
- mengubah/menambah/menghapus finding;
- menentukan/mengubah kategori atau urgency;
- mengarang nilai Hb, tanggal, atau sumber;
- memberi dosis/jadwal TTD tanpa pedoman approved;
- menganggap keluhan sebagai bukti diagnosis;
- menganggap jawaban kosong sebagai negatif;
- menunda pertolongan medis untuk tanda bahaya.

Jika input tidak lengkap/kontradiktif, LLM harus menyatakan keterbatasan dan
tidak menarik kesimpulan klinis.

## 6. Traceability
Setiap kalimat penjelasan harus dapat ditelusuri ke:
1. `finding_code`/`supporting_answers` dari rule engine;
2. `rule_id` pada `SCREENING_RULES_SPECIFICATION.md`;
3. `recommendation_id` pada `SCREENING_RECOMMENDATION_CATALOG.md`;
4. sumber pada `CLINICAL_EVIDENCE_BASE.md`.

## 7. Prompt (Kerangka)
Gunakan `AI_INTEGRATION.md` §5 sebagai dasar. Tambahan:
- sebutkan status skrining yang sudah ditentukan dan jangan diubah;
- sebutkan daftar finding yang diberikan dan larangan menambah;
- nyatakan bahwa data tidak lengkap/kontradiktif harus disampaikan;
- keluarkan JSON sesuai schema dan tidak ada teks di luar JSON.

## 8. Fallback
- Timeout/4xx/5xx/output invalid → status `fallback`.
- Fallback menampilkan temuan rule engine + teks edukasi yang disetujui,
  bukan teks bebas.
- Skrining tetap tersedia tanpa AI.
- Simpan `provider`, `model_id`, `prompt_version`, `status`, `created_at`;
  jangan simpan prompt berisi data kesehatan.

## 9. Kesesuaian Stage 6.1
Fondasi `input.ts`/`output.ts`/`run.ts` sudah mendukung:
- validasi input ketat dan penolakan identitas;
- validasi output, finding scope, allowlist rekomendasi/edukasi, disclaimer;
- timeout/error provider.
Yang belum: adapter HTTP, endpoint, autentikasi/ownership, katalog rekomendasi
approved, dan perluasan status Hb setelah cutoffs disetujui.

## 10. Status
- Kontrak output: `DEVELOPER_PROPOSED`.
- Pemakaian cutoff Hb di narasi: `NEEDS_CLINICAL_REVIEW`.
- Endpoint/provider: `NOT_IMPLEMENTED`.
- Semantic guardrail (diagnosis/dosis): perlu evaluator setelah wording approved.