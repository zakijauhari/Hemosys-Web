-- HEMOSYS — 0006: submit skrining atomik + idempotensi
--
-- Menambahkan idempotency key per pengguna dan satu RPC security definer
-- (private.submit_screening) agar sesi + jawaban tersimpan dalam satu
-- transaksi. Backend (service role) memvalidasi seluruh payload sebelum
-- memanggil fungsi ini; RPC tidak divalidasi ulang oleh PostgREST untuk
-- klien biasa dan tidak di-grant ke anon/authenticated.

begin;

-- Role service_role dibutuhkan oleh Supabase hosted; diuji lokal (PGlite)
-- role ini dibuat bila belum ada.
do $$
begin
  if not exists (select 1 from pg_catalog.pg_roles where rolname = 'service_role') then
    create role service_role nologin noinherit;
  end if;
end $$;

-- ============================================================
-- 1. Idempotency key: satu client_request_id per pengguna
-- ============================================================
alter table public.screening_sessions add column client_request_id uuid;

create unique index screening_sessions_client_request_id_unique
  on public.screening_sessions (user_id, client_request_id)
  where client_request_id is not null;

comment on column public.screening_sessions.client_request_id is
  'Kunci idempotensi yang dibuat klien; pengiriman ulang dengan kunci sama tidak membuat sesi duplikat.';

-- ============================================================
-- 2. RPC submit atomik (security definer)
-- ============================================================
create function private.submit_screening(
  p_user_id uuid,
  p_questionnaire_version text,
  p_ruleset_version text,
  p_client_request_id uuid,
  p_answers jsonb
) returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_session_id uuid;
begin
  if p_client_request_id is null then
    raise exception 'client_request_id wajib ada'
      using errcode = 'check_violation';
  end if;

  insert into public.screening_sessions (
    user_id, questionnaire_version, ruleset_version, status, submitted_at, client_request_id
  )
  values (
    p_user_id, p_questionnaire_version, p_ruleset_version, 'submitted', now(), p_client_request_id
  )
  on conflict (user_id, client_request_id) where client_request_id is not null
  do nothing
  returning id into v_session_id;

  if v_session_id is not null then
    insert into public.screening_answers (
      session_id, question_number, sub_field, answer_code, answer_text, numeric_value, unit
    )
    select
      v_session_id,
      (item->>'question_number')::smallint,
      coalesce(item->>'sub_field', ''),
      nullif(item->>'answer_code', ''),
      nullif(item->>'answer_text', ''),
      case
        when item->>'numeric_value' is null then null
        else (item->>'numeric_value')::numeric
      end,
      nullif(item->>'unit', '')
    from jsonb_array_elements(p_answers) as item
    where jsonb_typeof(item) = 'object';
  else
    select id into v_session_id
    from public.screening_sessions
    where user_id = p_user_id
      and client_request_id = p_client_request_id;
  end if;

  if v_session_id is null then
    raise exception 'gagal menentukan sesi skrining'
      using errcode = 'internal_error';
  end if;

  return v_session_id;
end;
$$;

revoke all on function private.submit_screening(uuid, text, text, uuid, jsonb) from public;
grant execute on function private.submit_screening(uuid, text, text, uuid, jsonb)
  to service_role;

comment on function private.submit_screening(uuid, text, text, uuid, jsonb) is
  'Menyimpan sesi submitted + jawaban dalam satu transaksi; idempoten per (user_id, client_request_id).';

commit;
