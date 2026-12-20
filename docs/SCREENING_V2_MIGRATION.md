# Screening v2 — Strategi Migrasi Database

Status: **rencana saja, belum dibuat/dijalankan.** Tidak ada migrasi yang
diterapkan ke Production maupun Staging. Data historis tidak dihapus.

## Prinsip
- **Aditif & non-destruktif.** Jangan drop tabel/kolom sebelum semua dependensi
  diketahui. Data 20 pertanyaan lama tetap tersimpan.
- **Pisahkan berdasarkan versi kontrak/kuestioner**, bukan menghapus.
- Migrasi harus aman untuk DB kosong **dan** DB berisi data lama.

## Skema yang ada (ringkas)
- `screening_sessions` (id, user_id, status, questionnaire_code, questionnaire_version,
  ruleset_version, submitted_at, created_at)
- `screening_answers` (session_id, question_number, sub_field, answer_code, answer_text,
  numeric_value, unit)
- `screening_results` (session_id, result jsonb, contract_version)
- RPC submission: `submit_screening` / `submit_screening_with_result` (service_role).

## Rencana (aditif)
1. **Versi baru**: gunakan `questionnaire_version = '2.0'` dan
   `contract_version = 'sirani-screening/2.0'` pada baris baru. Baris lama tetap
   `1.1` / `hemosys-result/1.0`.
2. **Identitas pertanyaan stabil**: simpan `question_id` (string) pada
   `screening_answers` via kolom baru nullable `question_id text` (backfill tidak
   diperlukan untuk baris lama; baris lama memakai `question_number`). Tambahkan
   unique `(session_id, question_id)` untuk sesi v2.
3. **Jawaban 30 pertanyaan**: `question_number` 1–30 tetap; `answer_text` menyimpan
   opsi/angka apa adanya; `answer_code` opsional. "Tidak ingin menjawab" dan kosong
   disimpan sebagai nilai eksplisit (bukan `NULL` negatif) sesuai kontrak UI.
4. **Hasil baru**: `screening_results.result` jsonb menyimpan `ScreeningV2Result`
   (`factors_to_consider`, `education`, `follow_up`, `evidence`, `notes`) dengan
   `contract_version='sirani-screening/2.0'`. Validasi dilakukan backend sebelum insert.
5. **RPC**: tambah RPC v2 (`submit_screening_v2`) terpisah; RPC lama dipertahankan
   agar histori/rollback aman.
6. **Query histori/Admin**: filter berdasarkan `contract_version` / `questionnaire_version`;
   hasil v1 tidak dirender dengan skema v2.

## Rollback
- Karena aditif: rollback = nonaktifkan pemakaian v2 di aplikasi (kembali ke v1),
  kolom/tabel baru dibiarkan. Tidak ada data hilang.
- Bila perlu hapus kolom baru: hanya setelah tidak ada baris v2 dan setelah backup.

## Urutan eksekusi (nanti, dengan persetujuan)
1. Backup/PITR check.
2. Terapkan migrasi aditif ke DB baru dulu; uji `npm run check:db` + skenario data lama.
3. Uji pada DB berisi data lama (baris v1 tetap utuh).
4. Baru aktifkan v2 di aplikasi (setelah trigger klinis disetujui).

## Status implementasi (tahap backend submit + frontend kuesioner)
- **Selesai**: migrasi `0014` (aditif) — `question_id` pada jawaban, `question_number` 1..30, `contract_version` v2, RPC `submit_screening_v2` (service_role saja). Divalidasi `npm run check:db` (lokal, tidak diterapkan ke DB mana pun).
- **Selesai**: endpoint `POST /api/screenings/v2` (validasi 30 jawaban, `evaluateScreeningV2` server-side, `validateScreeningV2Result`, idempotensi `client_request_id`, consent `health_data`).
- **Selesai**: frontend `/screening` memakai `ScreeningV2Page` (30 pertanyaan, 7 kelompok, progress, validasi, draft localStorage, submit + retry idempoten, tampilan hasil v2).
- **Selesai**: histori & detail V2 (`GET /api/screenings` has_result v2, `GET /api/screenings/:id` memakai `mapStoredV2Result` + `question_id`; `ScreeningHistoryPage` & `ScreeningDetailPage` menampilkan 30 jawaban + hasil v2).
- **Selesai**: Admin V2 (`admin/respondents` & `admin/screenings/[id]` memakai v2; endpoint `GET /api/admin/stats` agregat faktor/usia/tren; halaman Admin diperbarui).
- **Selesai**: AI Explanation V2 (`v2-prompt`, `v2-output`, `v2-semantic`, `v2-deterministic`, `v2-orchestrator`, endpoint `[id]/explanation` v2, `ScreeningV2ExplanationView` di detail; consent/kill switch/privacy gate/fallback).
- **Selesai**: pembersihan V1 (kuesioner 20 pertanyaan, Rule Engine V1, result contract V1, komponen hasil/penjelasan V1, AI V1, POST `/api/screenings` V1, test V1 terkait dihapus). Data/DB V1 tidak dihapus.
- **Catatan**: trigger B/C tetap nonaktif (`rule-engine.ts`). Migrasi `0014` belum diterapkan ke DB mana pun.
- **Selesai (final polish)**: `ScreeningV2Page` pasca-submit menampilkan `ScreeningV2ExplanationView` yang sama dengan halaman detail; hasil terakhir dipulihkan setelah reload via `localStorage` (`sirani.screening.v2.last:<userId>`) + `GET /api/screenings/:id`; tombol "Isi skrining baru". Validasi runtime AI (mock provider) mencakup primary→secondary sukses, kedua provider gagal, timeout, invalid output, semantic rejection, consent/kill switch, tanpa kategori aktif.
- **Prasyarat runtime nyata**: migrasi `0014` harus diterapkan ke Supabase sebelum submit V2 bisa menyimpan; `AI_EXPLANATION_ENABLED=true` + `TOKENHARBOR_*` + consent `ai_explanation` diperlukan agar narasi AI (bukan fallback deterministik) berjalan.
