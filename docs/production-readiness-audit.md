# SIRANI — Production Readiness Audit

Status: **draft audit (read-only)**. Bukan klaim kesiapan production. Semua
temuan berbasis bukti staging/source; hal yang bergantung pada infrastruktur
yang belum ada ditandai NOT VERIFIED.

Prioritas: pemisahan staging–production, keamanan data kesehatan remaja,
tidak mengklaim PASS tanpa bukti.

## A. Executive Summary

**Overall readiness: NOT READY.**

| Kategori | PASS | PARTIAL | FAIL | BLOCKED | NOT VERIFIED |
|---|---|---|---|---|---|
| Findings (PR-*) | 6 | 4 | 0 | 7 | 2 |

Ringkas: staging sehat dan teruji (consent, screening, TTD, RLS, hardening),
namun production belum dibuat dan beberapa blocker security/privacy/clinical/
operational belum selesai. Hasil staging **tidak** membuktikan kesiapan
production.

## B. Findings

| ID | Kategori | Severity | Status | Ringkas |
|---|---|---|---|---|
| PR-01 | Config/deploy | INFO | PASS | Build Pages deterministik (`dist`, tanpa `main`/`ratelimits`), SPA fallback bawaan |
| PR-02 | Security headers/CSP | INFO | PASS | `_headers` + CSP `connect-src` origin eksak saat build |
| PR-03 | Frontend secrets | INFO | PASS | Tidak ada secret/service-role di bundle |
| PR-04 | Migrations | INFO | PASS | 11 migration `0001–0011` tersedia |
| PR-05 | RLS/privileges (staging) | INFO | PASS | RLS aktif + policy owner; grants least-privilege (staging) |
| PR-06 | Runtime E2E (staging) | INFO | PASS | Consent, screening E2E, TTD, cross-user (satu arah) |
| PR-07 | Migration determinism | MEDIUM | AWAITING APPROVAL | REVOKE FIND-001 belum dikodifikasi; fresh DB dapat mereproduksi ACL ekstra |
| PR-08 | Production Supabase | HIGH | BLOCKED | Belum dibuat |
| PR-09 | Production Pages/env | HIGH | BLOCKED | Belum dibuat |
| PR-10 | Auth/email production | HIGH | BLOCKED | SMTP/konfirmasi/reset belum dikonfigurasi & diverifikasi |
| PR-11 | Rate limiting | HIGH | BLOCKED | Default fail-open; binding native tidak didukung Pages |
| PR-12 | Backup/PITR/restore | HIGH | NOT VERIFIED | Belum dikonfigurasi/diuji |
| PR-13 | Retention/DPIA | HIGH | BLOCKED | Retensi final & purge belum ada |
| PR-14 | Child data & privacy governance | CRITICAL | BLOCKED | UI guardian workflow dihapus (keputusan proyek); kewajiban legal tetap perlu peninjauan |
| PR-15 | Clinical rules | CRITICAL | BLOCKED | 34 ID tetap `PENDING_CLINICAL_REVIEW` |
| PR-16 | AI activation | MEDIUM | PARTIAL | Nonaktif (privacy gate default deny); belum ada consent `ai_explanation` |
| PR-17 | Monitoring/on-call | MEDIUM | BLOCKED | Belum ada |
| PR-18 | Cross-user isolation completeness | LOW | PARTIAL | Satu arah + RLS; arah lain belum |
| PR-19 | Screening eligibility | INFO | INFO | Rentang tetap 12–15; usulan 11–16 dibatalkan; tanpa perubahan implementasi |
| PR-20 | Guardian banner | INFO | PASS (UI) | Banner/checkbox wali dihapus dari UI; bukan penyelesaian kewajiban legal |

### Detail PR-14 — Child Data & Privacy Governance
- UI **tidak** menyediakan alur validasi wali tambahan (sesuai keputusan proyek).
- Dua consent utama tetap dipertahankan: `service` dan `health_data`.
- Persetujuan yang dikelola institusi/klien (di luar aplikasi) **harus dapat
  dibuktikan** oleh pihak pengendali data.
- Peninjauan legal & kelembagaan **tetap diperlukan** (UU No. 27/2022 PDP,
  pemrosesan data anak). **Tidak** ditandai PASS.

### Detail PR-19 — Screening Eligibility
- Rentang usia tetap **12–15 tahun** (inklusif).
- Usulan **11–16 tahun dibatalkan**.
- Tidak ada perubahan implementasi; validasi frontend & backend tetap 12–15.
- Eligibility runtime ditentukan `q1` (rule engine); `age_band` profil bukan gate.

### Detail PR-20 — Guardian Banner
- Banner kuning, teks wali, dan checkbox guardian acknowledgement **dihapus**
  dari halaman Persetujuan Privasi.
- Status UI PASS **setelah diuji**; penyelesaian UI **tidak** menyamai
  penyelesaian kewajiban legal.

## C. Production Blockers
- **Technical:** PR-08, PR-09, PR-07, PR-11, PR-17.
- **Security:** PR-11 (fail-open), PR-12, PR-17.
- **Privacy/legal:** PR-13, PR-14.
- **Clinical:** PR-15.
- **Operational:** PR-10, monitoring/PIC, domain/HTTPS, incident response.

## D. Production Infrastructure Checklist
| Item | Kebutuhan | Status |
|---|---|---|
| Supabase prod | project baru (region ap-southeast-1) | ❌ |
| Migrations 0001–0011 (+ PR-07 baru) | terapkan berurutan, deterministik | ❌ |
| RLS/privileges | verifikasi metadata di prod | ❌ |
| Env frontend | `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY` (fallback `VITE_SUPABASE_ANON_KEY`), opsional `VITE_CSP_CONNECT_SRC` | ❌ |
| Env backend | `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`(secret), `TOKENHARBOR_*`(secret), `RATE_LIMIT_ENFORCEMENT`, `ENVIRONMENT` | ❌ |
| Pages prod | project baru, branch `main`, build `npm run build`, output `dist` | ❌ |
| Auth | Site URL + `/auth/callback` + `/reset-password`, SMTP | ❌ |
| Rate limiting | mekanisme (WAF/KV/DO/Worker) + verifikasi | ❌ |
| Backup/PITR | aktifkan + uji restore | ❌ |
| Monitoring | log/alert/on-call | ❌ |
| Domain/HTTPS | domain + TLS + HSTS | ❌ |
| Clinical sign-off | 34 ID | ❌ |

## E. AI Activation Readiness
- **Integration readiness:** PARTIAL (kode ada, provider ter-gate).
- **Internal synthetic testing readiness:** PARTIAL (uji unit/mock; provider default-deny).
- **Real health-data readiness: NOT READY** (tanpa consent `ai_explanation`,
  kebijakan provider/retensi belum diverifikasi, tanpa DPIA, tanpa rate limit AI).

## F. Go-Live Decision
**NOT READY.** Alasan: infrastruktur production belum ada; rate limiting belum
aktif; backup/PITR/restore belum diuji; consent wali + UU PDP & retensi/DPIA
belum selesai; rules klinis belum disetujui; monitoring belum ada. Bukti staging
kuat tetapi tidak menetapkan kesiapan production.
