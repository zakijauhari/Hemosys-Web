-- HEMOSYS — 0004: hardening P0
-- 1) Akses admin ke data personal/audit hanya lewat backend (service role).
-- 2) Helper role pindah ke schema private (tidak terekspos PostgREST).
-- 3) Consent: consent_notices + actor/method/evidence; tulis hanya server.
-- 4) Metadata audit dibatasi allowlist lewat trigger.
-- 5) Trigger handle_new_user membersihkan display_name agar signup tidak gagal.
--
-- Precondition: consent_records kosong (proyek belum dirilis). Bila sudah ada
-- baris, backfill konsent terlebih dahulu; migrasi sengaja gagal dengan pesan jelas.

begin;

do $$
begin
  if exists (select 1 from public.consent_records) then
    raise exception 'Migrasi 0004 membutuhkan consent_records kosong; backfill consent_method/notice_version dulu';
  end if;
end $$;

-- ============================================================
-- 1. Helper otorisasi di schema private (tidak diekspos PostgREST)
-- ============================================================
create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated;

create function private.has_role(allowed_roles text[])
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.user_roles ur
    where ur.user_id = (select auth.uid())
      and ur.role = any (allowed_roles)
  );
$$;

create function private.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select private.has_role(array['admin', 'super_admin']::text[]);
$$;

revoke all on function private.has_role(text[]) from public;
revoke all on function private.is_admin() from public;
grant execute on function private.has_role(text[]) to authenticated;
grant execute on function private.is_admin() to authenticated;

-- ============================================================
-- 2. Cabut akses client admin/super_admin ke data personal & audit
-- ============================================================
drop policy if exists screening_sessions_select_admin on public.screening_sessions;
drop policy if exists screening_answers_select_admin on public.screening_answers;
drop policy if exists screening_results_select_admin on public.screening_results;
drop policy if exists screening_explanations_select_admin on public.screening_explanations;
drop policy if exists admin_audit_logs_select_super_admin on public.admin_audit_logs;

revoke select on public.admin_audit_logs from authenticated;

-- Policy konten memakai helper private; akses personal tidak lewat RLS admin.
drop policy if exists educational_contents_admin_all on public.educational_contents;
create policy educational_contents_admin_all on public.educational_contents
  for all to authenticated
  using (private.is_admin())
  with check (private.is_admin());

-- Helper lama tidak lagi dipakai policy mana pun.
drop function if exists public.is_super_admin();
drop function if exists public.is_admin();
drop function if exists public.has_role(text[]);

-- ============================================================
-- 3. Validasi metadata audit: allowlist + nilai skalar
-- ============================================================
create function private.validate_audit_metadata()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  bad_key text;
begin
  select k into bad_key
  from jsonb_object_keys(new.metadata) as k
  where k not in (
    'count', 'format', 'page', 'page_size', 'period', 'reason', 'result', 'status'
  )
  limit 1;

  if bad_key is not null then
    raise exception 'metadata audit memuat key tidak diizinkan: %', bad_key
      using errcode = 'check_violation';
  end if;

  if exists (
    select 1
    from jsonb_each(new.metadata) as e(k, v)
    where jsonb_typeof(e.v) not in ('string', 'number', 'boolean', 'null')
  ) then
    raise exception 'nilai metadata audit harus skalar'
      using errcode = 'check_violation';
  end if;

  return new;
end;
$$;

revoke all on function private.validate_audit_metadata() from public;

create trigger admin_audit_logs_validate_metadata
  before insert or update on public.admin_audit_logs
  for each row execute function private.validate_audit_metadata();

-- ============================================================
-- 4. Consent: notis versi + aktor/metode/bukti
-- ============================================================
create table public.consent_notices (
  version text primary key,
  title text not null,
  content_url text,
  content_hash text,
  effective_from timestamptz not null default now(),
  active boolean not null default true,
  created_at timestamptz not null default now(),
  constraint consent_notices_version_length
    check (char_length(version) between 1 and 40),
  constraint consent_notices_title_length
    check (char_length(title) between 1 and 200),
  constraint consent_notices_content_hash_length
    check (content_hash is null or char_length(content_hash) between 8 and 128)
);

comment on table public.consent_notices is
  'Versi pemberitahuan privasi/consent. Hanya ditulis server; tidak ada notis final yang di-seed.';

alter table public.consent_notices enable row level security;

create policy consent_notices_select_active on public.consent_notices
  for select to anon, authenticated
  using (active);

grant select on public.consent_notices to anon, authenticated;

-- consent_records: mechanism -> actor_type, tambah metode & bukti.
alter table public.consent_records
  drop constraint if exists consent_records_mechanism_check;
alter table public.consent_records rename column mechanism to actor_type;

alter table public.consent_records
  add column consent_method text not null,
  add column evidence_ref text,
  add column age_band_at_consent text,
  add constraint consent_records_actor_type_check
    check (actor_type in ('self', 'guardian')),
  add constraint consent_records_consent_method_check
    check (consent_method in ('digital', 'offline_school', 'institution')),
  add constraint consent_records_evidence_ref_length
    check (evidence_ref is null or char_length(evidence_ref) <= 200),
  add constraint consent_records_age_band_length
    check (age_band_at_consent is null or char_length(age_band_at_consent) <= 20),
  add constraint consent_records_notice_version_fk
    foreign key (notice_version) references public.consent_notices (version)
    on delete restrict;

comment on column public.consent_records.evidence_ref is
  'Referensi bukti proses consent (opaque). Jangan simpan identitas wali di sini tanpa tinjauan hukum.';

-- Client tidak boleh mengklaim consent (termasuk wali); hanya server.
drop policy if exists consent_records_insert_own on public.consent_records;
revoke insert on public.consent_records from authenticated;

-- ============================================================
-- 5. Trigger profil aman untuk signup
-- ============================================================
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name)
  values (
    new.id,
    nullif(left(btrim(coalesce(new.raw_user_meta_data ->> 'display_name', '')), 80), '')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

-- Trigger function tidak perlu dieksekusi langsung oleh client.
revoke all on function public.handle_new_user() from public;
revoke all on function public.set_updated_at() from public;

commit;
