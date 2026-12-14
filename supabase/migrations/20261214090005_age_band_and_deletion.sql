-- HEMOSYS — 0005: age_band (deklarasi mandiri) + permintaan penghapusan akun
--
-- Keputusan desain:
--   * Age gating memakai kelompok usia saja (under_12/12_15/16_17/18_plus),
--     di tabel terpisah, ditulis hanya lewat backend. Bukan verifikasi usia.
--   * Permintaan penghapusan akun: client hanya boleh membaca miliknya; semua
--     tulis lewat backend. Eksekusi hanya lewat Auth Admin API oleh super_admin.
--   * Tidak ada auto-delete/cron; retensi final belum ditetapkan.

begin;

-- ============================================================
-- 1. profile_age_bands: deklarasi mandiri, server-write only
-- ============================================================
create table public.profile_age_bands (
  user_id uuid primary key references auth.users (id) on delete cascade,
  age_band text not null,
  declared_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint profile_age_bands_value_check
    check (age_band in ('under_12', '12_15', '16_17', '18_plus'))
);

comment on table public.profile_age_bands is
  'Deklarasi mandiri kelompok usia. Bukan verifikasi usia/identitas; tidak dipakai untuk pemblokiran sebelum kebijakan institusi ditetapkan. Tulis hanya lewat backend.';

comment on column public.profile_age_bands.declared_at is
  'Waktu deklarasi pertama; perubahan nilai tidak mengubah kolom ini.';

alter table public.profile_age_bands enable row level security;

create policy profile_age_bands_select_own on public.profile_age_bands
  for select to authenticated
  using (user_id = (select auth.uid()));

create trigger profile_age_bands_set_updated_at
  before update on public.profile_age_bands
  for each row execute function public.set_updated_at();

-- ============================================================
-- 2. account_deletion_requests
-- ============================================================
create table public.account_deletion_requests (
  id uuid primary key default gen_random_uuid(),
  -- ON DELETE SET NULL: baris permintaan tetap sebagai bukti proses setelah
  -- akun dihapus; tidak menyimpan nama/email/data kesehatan.
  user_id uuid references auth.users (id) on delete set null,
  status text not null default 'pending',
  reason_code text,
  requested_at timestamptz not null default now(),
  reviewed_by uuid references auth.users (id) on delete set null,
  reviewed_at timestamptz,
  completed_at timestamptz,
  failure_code text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint account_deletion_requests_status_check
    check (status in ('pending', 'approved', 'rejected', 'cancelled', 'completed', 'failed')),
  constraint account_deletion_requests_reason_check
    check (reason_code is null or reason_code in ('no_longer_used', 'privacy', 'other')),
  constraint account_deletion_requests_failure_code_length
    check (failure_code is null or char_length(failure_code) between 1 and 60),
  constraint account_deletion_requests_completed_consistency
    check ((status = 'completed') = (completed_at is not null))
);

comment on table public.account_deletion_requests is
  'Permintaan penghapusan akun. Ditulis hanya backend; eksekusi hanya super_admin. Tidak menyimpan nama/email/data kesehatan.';

-- Satu permintaan aktif per pengguna; baris completed/failed tidak menghalangi.
create unique index account_deletion_requests_one_pending
  on public.account_deletion_requests (user_id)
  where status = 'pending';

create index account_deletion_requests_status_requested_idx
  on public.account_deletion_requests (status, requested_at desc);

alter table public.account_deletion_requests enable row level security;

create policy account_deletion_requests_select_own on public.account_deletion_requests
  for select to authenticated
  using (user_id = (select auth.uid()));

create trigger account_deletion_requests_set_updated_at
  before update on public.account_deletion_requests
  for each row execute function public.set_updated_at();

-- ============================================================
-- 3. Grant least privilege: client hanya membaca miliknya (via RLS);
--    semua insert/update/delete lewat backend (service role).
-- ============================================================
revoke all on public.profile_age_bands from anon, authenticated;
revoke all on public.account_deletion_requests from anon, authenticated;

grant select on public.profile_age_bands to authenticated;
grant select on public.account_deletion_requests to authenticated;

commit;
