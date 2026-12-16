# AI Explanation — Privacy Gate & Activation

Status: **desain, fail-closed. AI tidak aktif.**

## Alasan gate

AI Explanation mengirim **temuan terstruktur hasil skrining** (kode temuan + deskripsi,
status Hb non-interpretatif, arah follow-up) ke penyedia eksternal **TokenHarbor**.
Ini adalah pemrosesan + transfer data kesehatan ke pihak ketiga. Karena itu:

- Consent `service` dan `health_data` yang ada **tidak otomatis** mencakup
  pemrosesan/transfer AI eksternal.
- Diperlukan **purpose persetujuan tersendiri**: `ai_explanation`.

## Kondisi saat ini (repository)

- Skema `consent_records.purpose` sudah mengizinkan `('service','health_data','ai_explanation')`
  (migration `20261214090011`), tetapi `ai_explanation` **belum wajib/aktif**
  (`REQUIRED_CONSENT_PURPOSES` hanya `service`,`health_data`).
- Privacy notice masih **DRAFT** (`sirani-privacy-2026-12-draft`).
- Gate runtime `createPrivacyGate()` (di `functions/api/ai/_lib/privacy-gate.ts`)
  **default menolak**; endpoint explanation memakai gate ini sebagai default.

## Dua kill switch (keduanya wajib)

1. `AI_EXPLANATION_ENABLED === 'true'` — environment switch (default off).
2. `privacyGate()` — otorisasi runtime (default false / fail-closed).

Provider hanya dipanggil bila **keduanya** terpenuhi. Bila gagal → deterministic
fallback (Rule Engine tidak terpengaruh).

## Cara mengaktifkan (setelah keputusan client/legal)

1. Terbitkan privacy notice yang memuat klausa pemrosesan AI + transfer ke penyedia,
   dan ubah status dari DRAFT menjadi APPROVED (keputusan legal).
2. Set `ai_explanation` sebagai purpose persetujuan yang diminta saat onboarding.
3. Berikan `hasConsent` pada gate yang memeriksa `consent_records` untuk purpose
   `ai_explanation` dengan `notice_version` = versi notice aktif. Helper siap
   pakai: `hasGrantedAiExplanationConsent(client, userId)` (fail-closed), lalu
   wire `createPrivacyGate({ hasConsent: () => granted })` ke endpoint.
4. Set `AI_EXPLANATION_ENABLED=true` **hanya** setelah 1–3 selesai dan diuji.

## Keputusan yang masih diperlukan (client/legal)

- Dasar hukum pemrosesan data kesehatan anak (UU PDP) untuk transfer ke AI eksternal.
- Penyedia AI, lokasi pemrosesan, dan ketentuan pemrosesan data (DPA/DPIA).
- Isi klausa AI pada privacy notice + mekanisme persetujuan/penarikan.
- Kebijakan retensi data yang dikirim ke penyedia.

## Jaminan teknis (sudah ada)

- Input hanya temuan terstruktur; **tanpa** identitas/email/ID/jawaban mentah.
- Output divalidasi skema + validator semantik klinis; pelanggaran → fallback.
- Log hanya metadata operasional (tanpa prompt/jawaban/konten kesehatan).
- Cache lintas akun dimatikan (`X-TH-Cache-Control: force-refresh`).

## Status

- Staging & Production: **AI TIDAK AKTIF** (gate fail-closed + env default off).
- Aman untuk pengujian sintetis lokal; **belum** diaktifkan untuk data nyata.
