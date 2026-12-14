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
