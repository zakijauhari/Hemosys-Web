# SIRANI — Production Preparation (Staging/Production Separation)

Status: **rencana**. Belum ada provisioning production, perubahan database,
deployment, atau perubahan konfigurasi infrastruktur pada tahap ini.

## A. Environment Matrix

| Komponen | Staging | Production |
|---|---|---|
| Git branch | `staging` | `main` (rencana) |
| Supabase | `Hemosys-Staging` (`okuwrmehwlgrcdcxedsv`, ap-southeast-1) | Belum dibuat |
| Cloudflare Pages | `sirani-staging` | Belum dibuat |
| URL | `https://sirani-staging.pages.dev/` | Belum dibuat |
| Database | Existing staging | Database baru (fresh) |
| Secrets | Staging secrets | Secrets baru (terpisah) |
| Data | Data pengujian | Data production |
| Deployment | Existing | Belum dikonfigurasi |

Aturan: **jangan** memakai database staging sebagai production; **jangan**
menyalin data pengujian ke production; **jangan** menganggap `sirani-staging`
sebagai production.

## B. Environment Variables (nama saja — tanpa nilai)

| Variabel | Fungsi | Lokasi | Catatan |
|---|---|---|---|
| `VITE_SUPABASE_URL` | URL Supabase frontend | Pages env (build) | Publik; sama dengan `SUPABASE_URL` |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | key publik frontend | Pages env (build) | Publik; prioritas |
| `VITE_SUPABASE_ANON_KEY` | fallback key publik | Pages env (build) | Opsional |
| `VITE_CSP_CONNECT_SRC` | origin tambahan CSP | Pages env (build) | Opsional |
| `SUPABASE_URL` | URL Supabase backend | Pages secret/env | Server saja |
| `SUPABASE_SERVICE_ROLE_KEY` | key backend (bypass RLS) | Pages **secret** | Jangan `VITE_` |
| `TOKENHARBOR_API_KEY` | provider AI | Pages **secret** | AI disabled |
| `TOKENHARBOR_BASE_URL` / `TOKENHARBOR_MODEL` / `TOKENHARBOR_TIMEOUT_MS` | konfigurasi provider | Pages env | AI disabled |
| `RATE_LIMIT_ENFORCEMENT` | mode rate limit | Pages env | Default kosong = fail-open |
| `ENVIRONMENT` | penanda environment | Pages env | `production` mewajibkan rate limit |

Prinsip: `VITE_*` hanya untuk nilai publik; secret server tanpa prefix `VITE_`.
Jangan menuliskan nilai secret ke repo.

## C. Migration Deployment Plan (production kosong)

Urutan penerapan (semuanya dari `supabase/migrations/`):

1. `20261214090001_initial_schema.sql`
2. `20261214090002_rls_policies.sql`
3. `20261214090003_seed_demo_content.sql`
4. `20261214090004_hardening_p0.sql` (prasyarat: `consent_records` kosong)
5. `20261214090005_age_band_and_deletion.sql`
6. `20261214090006_screening_submission.sql`
7. `20261214090007_expose_screening_rpc.sql`
8. `20261214090008_service_role_table_grants.sql`
9. `20261214090009_screening_result_contract.sql`
10. `20261214090010_ttd_checklist.sql`
11. `20261214090011_privacy_consent.sql`
12. **(usulan, belum dibuat)** migration PR-07 least-privilege `consent_notices`

Prasyarat & verifikasi:
- Terapkan berurutan melalui mekanisme resmi (`supabase db push`) setelah
  password/token tersedia; **jangan** `db reset` pada data nyata.
- Verifikasi: respons `/api/health`, `GET /api/account/consent` 200, halaman
  `/consent`, submit screening sintetis, TTD set/mark/cancel, metadata RLS
  (`pg_policies`, `has_table_privilege`).
- Jangan mengekspor data uji dari staging.

## D. Cloudflare Deployment Plan

- **Staging (ada):** project `sirani-staging`, branch `staging`, build
  `npm run build`, output `dist`, Functions dari `functions/`, SPA fallback
  bawaan, `_headers` di-emit plugin Vite.
- **Production (perlu dibuat):** project baru (mis. `hemosys-prod`), branch
  `main`, build `npm run build`, output `dist`, env & secret baru.
- Branch mapping usulan: `staging → sirani-staging`, `main → hemosys-prod`.
- Jangan `wrangler pages deploy` ke satu project untuk dua environment;
  hubungkan via Git per project.

## E. Production Blockers (belum terselesaikan — bukan PASS)

- Production Supabase belum dibuat (PR-08).
- Production Pages belum dibuat (PR-09).
- SMTP & auth email belum diverifikasi (PR-10).
- Rate limiting production belum tersedia & terverifikasi (PR-11).
- Backup & restore belum diuji (PR-12).
- Monitoring & on-call belum tersedia (PR-17).
- Retention & DPIA belum selesai (PR-13).
- Peninjauan legal pemrosesan data anak belum selesai (PR-14).
- Persetujuan klinis Rule Engine belum diperoleh (PR-15).
- AI untuk data kesehatan nyata tetap **disabled** (PR-16).
- PR-07: REVOKE least-privilege belum dikodifikasi (usulan migration).

Mendokumentasikan blocker **tidak** berarti menyelesaikannya.
