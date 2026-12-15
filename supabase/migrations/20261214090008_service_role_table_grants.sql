-- HEMOSYS — 0008: least-privilege table grants untuk service_role
--
-- service_role hanya dipakai server-side dan bukan pengganti RLS. Grant di
-- bawah mengikuti operasi yang benar-benar dilakukan backend saat ini:
--   profiles/user_roles/screening_*: SELECT
--   profile_age_bands/account_deletion_requests: SELECT, INSERT, UPDATE
--   admin_audit_logs: INSERT
--   educational_contents, consent_*, ttd_*: belum dipakai backend (tanpa grant)
--
-- RPC public.submit_screening dan private.submit_screening tetap memakai grant
-- EXECUTE yang sudah ada; migration ini tidak mengubah RLS/policy.

begin;

grant usage on schema public to service_role;

-- Mulai dari baseline bersih untuk objek yang sudah ada.
revoke all on all tables in schema public from service_role;
revoke all on all sequences in schema public from service_role;

-- Baca data yang diperlukan endpoint pengguna/admin.
grant select on public.profiles to service_role;
grant select on public.user_roles to service_role;
grant select on public.screening_sessions to service_role;
grant select on public.screening_answers to service_role;
grant select on public.screening_results to service_role;
grant select on public.screening_explanations to service_role;

-- Tulis hanya pada tabel yang memang ditulis backend.
-- Upsert age band memakai INSERT ... ON CONFLICT (user_id) DO UPDATE, lalu
-- membaca kembali row hasilnya.
grant select, insert, update on public.profile_age_bands to service_role;
-- Pembuatan permintaan = INSERT; pembatalan oleh pengguna dan transisi status
-- oleh admin = UPDATE existing row, lalu SELECT hasilnya.
grant select, insert, update on public.account_deletion_requests to service_role;
-- Audit hanya ditulis (INSERT); tidak ada endpoint baca audit di backend.
grant insert on public.admin_audit_logs to service_role;

-- Objek baru pada migration berikutnya wajib memakai GRANT eksplisit sesuai
-- kebutuhan masing-masing. Tidak ada default privilege otomatis di sini.

-- Verifikasi matriks privilege, RLS, dan RPC. Gagal = rollback migration.
do $$
declare
  v_bad text;
begin
  with expected(table_name, can_select, can_insert, can_update, can_delete) as (
    values
      ('profiles', true, false, false, false),
      ('user_roles', true, false, false, false),
      ('screening_sessions', true, false, false, false),
      ('screening_answers', true, false, false, false),
      ('screening_results', true, false, false, false),
      ('screening_explanations', true, false, false, false),
      ('profile_age_bands', true, true, true, false),
      ('account_deletion_requests', true, true, true, false),
      ('admin_audit_logs', false, true, false, false),
      ('educational_contents', false, false, false, false),
      ('consent_notices', false, false, false, false),
      ('consent_records', false, false, false, false),
      ('ttd_schedules', false, false, false, false),
      ('ttd_logs', false, false, false, false)
  )
  select table_name into v_bad
  from expected
  where has_table_privilege('service_role', format('public.%I', table_name), 'select') <> can_select
     or has_table_privilege('service_role', format('public.%I', table_name), 'insert') <> can_insert
     or has_table_privilege('service_role', format('public.%I', table_name), 'update') <> can_update
     or has_table_privilege('service_role', format('public.%I', table_name), 'delete') <> can_delete
  limit 1;

  if v_bad is not null then
    raise exception 'Grant service_role tidak sesuai matriks untuk tabel: %', v_bad;
  end if;

  -- RLS harus tetap aktif pada seluruh tabel aplikasi.
  select string_agg(c.relname, ', ' order by c.relname) into v_bad
  from pg_class c
  join pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'public' and c.relkind = 'r' and not c.relrowsecurity;
  if v_bad is not null then
    raise exception 'RLS tidak aktif pada tabel: %', v_bad;
  end if;

  -- RPC tetap hanya untuk role yang diizinkan.
  if not has_function_privilege(
    'service_role', 'public.submit_screening(uuid,text,text,uuid,jsonb)', 'execute'
  ) then
    raise exception 'service_role kehilangan EXECUTE public.submit_screening';
  end if;
  if has_function_privilege(
    'anon', 'public.submit_screening(uuid,text,text,uuid,jsonb)', 'execute'
  ) or has_function_privilege(
    'authenticated', 'public.submit_screening(uuid,text,text,uuid,jsonb)', 'execute'
  ) then
    raise exception 'Wrapper RPC terekspos ke role klien';
  end if;
  if has_function_privilege(
    'anon', 'private.submit_screening(uuid,text,text,uuid,jsonb)', 'execute'
  ) or has_function_privilege(
    'authenticated', 'private.submit_screening(uuid,text,text,uuid,jsonb)', 'execute'
  ) then
    raise exception 'Implementasi RPC private terekspos ke role klien';
  end if;

  -- Role klien tidak boleh mendapat tambahan tulis pada tabel service-only.
  if has_table_privilege('anon', 'public.admin_audit_logs', 'select')
     or has_table_privilege('anon', 'public.admin_audit_logs', 'insert')
     or has_table_privilege('anon', 'public.admin_audit_logs', 'update')
     or has_table_privilege('anon', 'public.admin_audit_logs', 'delete')
     or has_table_privilege('authenticated', 'public.admin_audit_logs', 'select')
     or has_table_privilege('authenticated', 'public.admin_audit_logs', 'insert')
     or has_table_privilege('authenticated', 'public.admin_audit_logs', 'update')
     or has_table_privilege('authenticated', 'public.admin_audit_logs', 'delete') then
    raise exception 'admin_audit_logs tidak boleh dapat diakses role klien';
  end if;
  if has_table_privilege('anon', 'public.profile_age_bands', 'insert')
     or has_table_privilege('anon', 'public.profile_age_bands', 'update')
     or has_table_privilege('anon', 'public.profile_age_bands', 'delete')
     or has_table_privilege('authenticated', 'public.profile_age_bands', 'insert')
     or has_table_privilege('authenticated', 'public.profile_age_bands', 'update')
     or has_table_privilege('authenticated', 'public.profile_age_bands', 'delete') then
    raise exception 'profile_age_bands tetap harus server-write only';
  end if;
  if has_table_privilege('anon', 'public.account_deletion_requests', 'insert')
     or has_table_privilege('anon', 'public.account_deletion_requests', 'update')
     or has_table_privilege('anon', 'public.account_deletion_requests', 'delete')
     or has_table_privilege('authenticated', 'public.account_deletion_requests', 'insert')
     or has_table_privilege('authenticated', 'public.account_deletion_requests', 'update')
     or has_table_privilege('authenticated', 'public.account_deletion_requests', 'delete') then
    raise exception 'account_deletion_requests tetap harus server-write only';
  end if;

  raise notice 'PASS service_role: matriks grant, RLS, dan RPC sesuai';
end $$;

commit;