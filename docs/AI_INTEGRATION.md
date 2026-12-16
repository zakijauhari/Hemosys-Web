# HEMOSYS — AI Integration (TokenHarbor)

**Versi:** 1.0-draft

## 1. Tujuan

LLM digunakan untuk mengubah temuan rule engine menjadi penjelasan edukatif yang mudah dipahami remaja. LLM bukan mesin skrining, bukan penentu kategori, dan bukan pemberi diagnosis.

## 2. Arsitektur dan Secret

- Pemanggilan TokenHarbor hanya dari Cloudflare Worker/Pages Function.
- API key disimpan sebagai Cloudflare Secret, misalnya `TOKENHARBOR_API_KEY`.
- Endpoint/model disimpan sebagai konfigurasi server.
- Jangan menggunakan variabel frontend `VITE_*` untuk secret.
- Jangan mengirim API key ke browser, log, source map, atau repositori.
- Verifikasi endpoint, model, format kompatibel, rate limit, biaya, dan kebijakan retensi provider sebelum integrasi.

## 3. Input yang Diizinkan

Kirim hanya data minimum:
- finding code dan deskripsi hasil rule engine;
- status hasil Hb yang sudah diproses atau status belum tersedia;
- materi edukasi yang telah disetujui;
- rentang usia bila diperlukan untuk gaya bahasa.

Jangan kirim nama, email, alamat, nomor identitas, token autentikasi, atau jawaban mentah yang tidak diperlukan.

## 4. Output yang Diharapkan

```json
{
  "summary": "Penjelasan singkat yang tidak mendiagnosis.",
  "findings_explained": [
    {
      "finding_code": "reported_frequent_fatigue",
      "explanation": "..."
    }
  ],
  "education_links": ["slug-materi-approved"],
  "next_steps": ["..."],
  "disclaimer": "Hasil ini merupakan skrining awal, bukan diagnosis."
}
```

Server memeriksa bahwa setiap `finding_code` berasal dari input dan semua `education_links` ada di katalog approved. Teks `next_steps` harus dibatasi ke rekomendasi yang disetujui; idealnya gunakan template/katalog server-side daripada teks bebas.

## 5. System Prompt — Kerangka

> Anda adalah penjelas edukasi kesehatan untuk platform HEMOSYS. Anda membantu menjelaskan temuan skrining awal kepada remaja putri dengan bahasa Indonesia yang sederhana, empatik, dan tidak menakut-nakuti.
>
> Gunakan hanya temuan terstruktur dan materi approved yang diberikan. Jangan menambah temuan, mengubah hasil, membuat skor/kategori, menyatakan diagnosis anemia, mengarang nilai Hb, menyarankan obat atau dosis, atau memberikan instruksi medis personal.
>
> Jika data Hb tidak tersedia, nyatakan bahwa status Hb belum diketahui. Jelaskan bahwa gejala dan pola kebiasaan tidak cukup untuk memastikan anemia. Jika pengguna melaporkan keluhan atau hasil yang memerlukan evaluasi, arahkan hanya sesuai teks tindak lanjut yang telah disetujui.
>
> Keluarkan JSON sesuai skema. Jangan sertakan teks di luar JSON.

## 6. Validasi dan Fallback

- Atur timeout yang masuk akal.
- Retry terbatas hanya untuk error sementara; hindari retry tak terkendali.
- Batasi token input/output.
- Validasi JSON dan enum.
- Tolak finding code yang tidak ada di input.
- Tolak diagnosis, rekomendasi obat/dosis, atau kategori yang tidak diizinkan.
- Bila provider gagal, simpan status `fallback` dan tampilkan template rule-based yang disetujui.
- Jangan menahan hasil skrining karena AI tidak tersedia.

## 7. Keamanan dan Privasi

- Minimalkan data yang dikirim ke provider.
- Periksa ketentuan penggunaan dan pemrosesan data TokenHarbor.
- Jangan log prompt yang mengandung data sensitif.
- Terapkan rate limit per akun dan batas global.
- Simpan model ID, prompt version, status, dan timestamp untuk audit; jangan menyimpan data lebih dari yang diperlukan.
- Sediakan cara menonaktifkan AI tanpa mematikan skrining.

## 8. Pengujian AI

- Output valid untuk setiap jenis finding.
- Output tidak menyatakan diagnosis.
- Output tidak mengarang Hb.
- Output tidak menambah finding.
- Output tidak memberi dosis.
- Output tidak menyimpulkan jawaban kosong.
- Prompt injection pada konten pengguna tidak mengubah batasan.
- JSON malformed ditolak.
- Timeout/429/5xx memicu fallback.
- Provider/API key tidak pernah muncul di browser/log publik.

## 9. Stage 6.1 — Fondasi dan Status Verifikasi

### 9.1 Aturan skrining
`docs/HEMOSYS_SCREENING_RULES.md` masih **1.0-draft, belum disetujui klinis**.
Tidak ditemukan skor, bobot, kategori risiko, ambang Hb, atau katalog tindak
lanjut final. Sejak Stage 6.4.5, backend menulis `screening_results` memakai
`hemosys-engine/1.0.0`, `hemosys-ruleset/1.0.0`, dan
`hemosys-result/1.0`; `RULESET_VERSION_PENDING` hanya untuk data historis.
TokenHarbor tetap tidak terhubung dan bagian AI tetap **BLOCKED** sampai kontrak
penjelasan disetujui.

### 9.2 Fondasi yang diimplementasikan
- Interface provider-netral `functions/api/ai/_lib/provider.ts`.
- Validasi input ketat `input.ts`: hanya finding code/description, status Hb
  non-interpretatif, dan age band; menolak identitas/jawaban mentah.
- Validasi output `output.ts`: finding tidak boleh bertambah/hilang, education
  links/next steps hanya dari allowlist approved, disclaimer server-side tetap.
- Orkestrasi `run.ts`: validasi input, timeout, pemetaan error provider 4xx/5xx,
  dan penolakan output invalid. Tidak ada pemanggilan HTTP nyata.
- Validasi konfigurasi server `config.ts`; nilai secret tidak pernah masuk pesan
  error.
- Mock provider hanya untuk unit test. **Adapter HTTP TokenHarbor belum dibuat**
  karena base URL, path endpoint, model, format request/response, batas rate,
  dan kebijakan retensi provider belum terverifikasi.

### 9.3 Autentikasi, endpoint, dan frontend
Endpoint AI belum dibuat. Autentikasi/ownership memerlukan rule engine dan
kontrak hasil yang disetujui. Tidak ada UI AI, data kesehatan nyata, atau API
key sungguhan yang dipakai pada tahap ini.

### 9.4 Data minimum dan environment
Input AI dirancang hanya berisi finding code/description, status Hb
(`not_assessed`/`unknown`), dan age band opsional. Tidak ada nama, email,
token, jawaban mentah, atau identitas langsung. Secret server:
`TOKENHARBOR_API_KEY`, `TOKENHARBOR_BASE_URL`, `TOKENHARBOR_MODEL`,
`TOKENHARBOR_TIMEOUT_MS`; untuk staging isi lewat Cloudflare Pages
Variables/Secrets, bukan `VITE_*`, source, atau Git.

### 9.5 Yang masih diperlukan
- Persetujuan klinis flag, kategori (jika ada), ambang/wording Hb, dan katalog
  tindak lanjut/edukasi.
- Integrasi rule engine domain (Stage 6.3.2/6.3.3) ke `screening_results`, API, dan UI sebelum AI explanation.
- Kontrak TokenHarbor resmi (endpoint, model, auth header, format, timeout,
  rate limit, retensi) sebelum adapter HTTP dan endpoint AI.
- Evaluasi semantik output (diagnosis/dosis/kategori) setelah wording approved.

## 10. Stage 6.5.9 — Integrasi Backend dan Frontend

- Endpoint: `POST /api/screenings/:id/explanation`.
  - Wajib autentikasi dan ownership; `user_id` selalu dari token.
  - Hanya membaca `screening_results` yang sudah tersimpan; Rule Engine tidak
    dihitung ulang.
  - Hasil `not_recorded`/`unavailable` dijawab `409`; bukan interpretasi klinis.
- Orkestrator dipanggil dengan privacy gate default **menolak**. AI tidak pernah
  dipaksa aktif di endpoint ini.
- Urutan: deterministic dibangun lebih dulu → primary (DeepSeek) → secondary
  (MiMo) → deterministic. Kegagalan konfigurasi/provider mengembalikan
  deterministic tanpa menghilangkan hasil.
- Respons frontend hanya memuat `explanation_source`, ringkasan,
  findings, education links, next steps, consistency notes, dan disclaimer.
  Provider/model/metadata internal tidak dikirim.
- Frontend menampilkan sumber secara transparan: `ai` = “Dibuat dengan bantuan
  AI”; `deterministic` = “Penjelasan otomatis”. Kode internal `REC-*` dipetakan
  ke label tema katalog; slug edukasi dipetakan ke artikel.
- Loading/error tidak menyembunyikan hasil Rule Engine; retry hanya untuk error
  sementara (0/5xx).
- Belum diuji: live health data, rate limit produksi, audit persistence, dan
  penilaian klinis atas kualitas kalimat AI.
