-- HEMOSYS — 0002: Row Level Security, helper otorisasi, dan grant.
-- Prinsip: deny-by-default. Semua tabel ber-RLS; tanpa policy = tanpa akses.
-- Otorisasi admin diverifikasi di server (role dibaca dari user_roles via
-- service role / security definer), bukan dari body request.

begin;

-- Role standar Supabase; dibuat bila belum ada (mis. saat uji lokal).
do $$
begin
  if not exists (select 1 from pg_catalog.pg_roles where rolname = 'anon') then
    create role anon nologin noinherit;
  end if;
  if not exists (select 1 from pg_catalog.pg_roles where rolname = 'authenticated') then
    create role authenticated nologin noinherit;
  end if;
end $$;

grant usage on schema public to anon, authenticated;

-- ============================================================
-- Helper otorisasi (security definer: membaca user_roles tanpa RLS)
-- ============================================================
create function public.has_role(allowed_roles text[])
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

create function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.has_role(array['admin', 'super_admin']::text[]);
$$;

create function public.is_super_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.has_role(array['super_admin']::text[]);
$$;

revoke all on function public.has_role(text[]) from public;
revoke all on function public.is_admin() from public;
revoke all on function public.is_super_admin() from public;
grant execute on function public.has_role(text[]) to authenticated;
grant execute on function public.is_admin() to authenticated;
grant execute on function public.is_super_admin() to authenticated;

-- ============================================================
-- profiles
-- ============================================================
alter table public.profiles enable row level security;

create policy profiles_select_own on public.profiles
  for select to authenticated
  using (id = (select auth.uid()));

create policy profiles_update_own on public.profiles
  for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));
-- Insert hanya lewat trigger handle_new_user (security definer). Tanpa policy insert.

-- ============================================================
-- user_roles: pengguna hanya membaca role miliknya.
-- Tidak ada policy insert/update/delete => hanya service role yang bisa menulis.
-- ============================================================
alter table public.user_roles enable row level security;

create policy user_roles_select_own on public.user_roles
  for select to authenticated
  using (user_id = (select auth.uid()));

-- ============================================================
-- consent_records: append-only milik sendiri.
-- ============================================================
alter table public.consent_records enable row level security;

create policy consent_records_select_own on public.consent_records
  for select to authenticated
  using (user_id = (select auth.uid()));

create policy consent_records_insert_own on public.consent_records
  for insert to authenticated
  with check (user_id = (select auth.uid()));

-- ============================================================
-- screening_sessions: pemilik penuh selama draft; admin boleh membaca.
-- ============================================================
alter table public.screening_sessions enable row level security;

create policy screening_sessions_select_own on public.screening_sessions
  for select to authenticated
  using (user_id = (select auth.uid()));

create policy screening_sessions_select_admin on public.screening_sessions
  for select to authenticated
  using (public.is_admin());

create policy screening_sessions_insert_own on public.screening_sessions
  for insert to authenticated
  with check (user_id = (select auth.uid())
    and status = 'draft'
    and submitted_at is null);

create policy screening_sessions_update_own_draft on public.screening_sessions
  for update to authenticated
  using (user_id = (select auth.uid()) and status = 'draft')
  with check (user_id = (select auth.uid())
    and status in ('draft', 'submitted'));

create policy screening_sessions_delete_own_draft on public.screening_sessions
  for delete to authenticated
  using (user_id = (select auth.uid()) and status = 'draft');

-- ============================================================
-- screening_answers: hanya lewat sesi milik sendiri dan hanya saat draft.
-- ============================================================
alter table public.screening_answers enable row level security;

create policy screening_answers_select_own on public.screening_answers
  for select to authenticated
  using (exists (
    select 1 from public.screening_sessions s
    where s.id = screening_answers.session_id
      and s.user_id = (select auth.uid())
  ));

create policy screening_answers_select_admin on public.screening_answers
  for select to authenticated
  using (public.is_admin());

create policy screening_answers_insert_own_draft on public.screening_answers
  for insert to authenticated
  with check (exists (
    select 1 from public.screening_sessions s
    where s.id = screening_answers.session_id
      and s.user_id = (select auth.uid())
      and s.status = 'draft'
  ));

create policy screening_answers_update_own_draft on public.screening_answers
  for update to authenticated
  using (exists (
    select 1 from public.screening_sessions s
    where s.id = screening_answers.session_id
      and s.user_id = (select auth.uid())
      and s.status = 'draft'
  ))
  with check (exists (
    select 1 from public.screening_sessions s
    where s.id = screening_answers.session_id
      and s.user_id = (select auth.uid())
      and s.status = 'draft'
  ));

create policy screening_answers_delete_own_draft on public.screening_answers
  for delete to authenticated
  using (exists (
    select 1 from public.screening_sessions s
    where s.id = screening_answers.session_id
      and s.user_id = (select auth.uid())
      and s.status = 'draft'
  ));

-- ============================================================
-- screening_results: baca pemilik/admin; tulis hanya server.
-- ============================================================
alter table public.screening_results enable row level security;

create policy screening_results_select_owner on public.screening_results
  for select to authenticated
  using (exists (
    select 1 from public.screening_sessions s
    where s.id = screening_results.session_id
      and s.user_id = (select auth.uid())
  ));

create policy screening_results_select_admin on public.screening_results
  for select to authenticated
  using (public.is_admin());

-- ============================================================
-- screening_explanations: baca pemilik/admin; tulis hanya server.
-- ============================================================
alter table public.screening_explanations enable row level security;

create policy screening_explanations_select_owner on public.screening_explanations
  for select to authenticated
  using (exists (
    select 1
    from public.screening_results r
    join public.screening_sessions s on s.id = r.session_id
    where r.id = screening_explanations.result_id
      and s.user_id = (select auth.uid())
  ));

create policy screening_explanations_select_admin on public.screening_explanations
  for select to authenticated
  using (public.is_admin());

-- ============================================================
-- ttd_schedules: CRUD pemilik.
-- ============================================================
alter table public.ttd_schedules enable row level security;

create policy ttd_schedules_select_own on public.ttd_schedules
  for select to authenticated
  using (user_id = (select auth.uid()));

create policy ttd_schedules_insert_own on public.ttd_schedules
  for insert to authenticated
  with check (user_id = (select auth.uid()));

create policy ttd_schedules_update_own on public.ttd_schedules
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy ttd_schedules_delete_own on public.ttd_schedules
  for delete to authenticated
  using (user_id = (select auth.uid()));

-- ============================================================
-- ttd_logs: CRUD pemilik; schedule yang dirujuk wajib milik sendiri.
-- ============================================================
alter table public.ttd_logs enable row level security;

create policy ttd_logs_select_own on public.ttd_logs
  for select to authenticated
  using (user_id = (select auth.uid()));

create policy ttd_logs_insert_own on public.ttd_logs
  for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and (
      schedule_id is null
      or exists (
        select 1 from public.ttd_schedules s
        where s.id = ttd_logs.schedule_id
          and s.user_id = (select auth.uid())
      )
    )
  );

create policy ttd_logs_update_own on public.ttd_logs
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (
    user_id = (select auth.uid())
    and (
      schedule_id is null
      or exists (
        select 1 from public.ttd_schedules s
        where s.id = ttd_logs.schedule_id
          and s.user_id = (select auth.uid())
      )
    )
  );

create policy ttd_logs_delete_own on public.ttd_logs
  for delete to authenticated
  using (user_id = (select auth.uid()));

-- ============================================================
-- educational_contents: publik hanya approved/published;
-- tulis hanya admin (lewat API server-side yang memverifikasi role).
-- ============================================================
alter table public.educational_contents enable row level security;

create policy educational_contents_select_public on public.educational_contents
  for select to anon, authenticated
  using (status in ('approved', 'published'));

create policy educational_contents_admin_all on public.educational_contents
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ============================================================
-- admin_audit_logs: baca hanya super_admin; tulis hanya server.
-- ============================================================
alter table public.admin_audit_logs enable row level security;

create policy admin_audit_logs_select_super_admin on public.admin_audit_logs
  for select to authenticated
  using (public.is_super_admin());

-- ============================================================
-- Grants (least privilege; RLS tetap penyaring baris)
-- ============================================================
revoke all on all tables in schema public from anon, authenticated;

grant select, update on public.profiles to authenticated;
grant select on public.user_roles to authenticated;
grant select, insert on public.consent_records to authenticated;
grant select, insert, update, delete on public.screening_sessions to authenticated;
grant select, insert, update, delete on public.screening_answers to authenticated;
grant select on public.screening_results to authenticated;
grant select on public.screening_explanations to authenticated;
grant select, insert, update, delete on public.ttd_schedules to authenticated;
grant select, insert, update, delete on public.ttd_logs to authenticated;
grant select, insert, update, delete on public.educational_contents to authenticated;
grant select on public.admin_audit_logs to authenticated;

grant select on public.educational_contents to anon;

commit;
