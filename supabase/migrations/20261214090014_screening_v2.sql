begin;

-- SIRANI v2 — dukungan skema & RPC untuk kuesioner 30 pertanyaan dan kontrak
-- hasil 'sirani-screening/2.0'. Aditif & non-destruktif: baris/hasil lama
-- (question_number 1..20, contract_version hemosys-result/1.0) tetap utuh dan
-- tidak ditafsirkan ulang.

-- 1) Perluas question_number agar mendukung 30 pertanyaan.
alter table public.screening_answers
  drop constraint if exists screening_answers_question_number_check;
alter table public.screening_answers
  add constraint screening_answers_question_number_check
  check (question_number between 1 and 30);

-- 2) Identitas pertanyaan stabil untuk v2 (nullable untuk baris historis).
alter table public.screening_answers
  add column if not exists question_id text;
alter table public.screening_answers
  drop constraint if exists screening_answers_question_id_format;
alter table public.screening_answers
  add constraint screening_answers_question_id_format
  check (question_id is null or question_id ~ '^[a-z0-9_]{1,80}$');
create unique index if not exists screening_answers_session_question_unique
  on public.screening_answers (session_id, question_id)
  where question_id is not null;

-- 3) Izinkan contract_version v2 di samping v1.
alter table public.screening_results
  drop constraint if exists screening_results_contract_version_format;
alter table public.screening_results
  add constraint screening_results_contract_version_format
  check (
    contract_version is null
    or contract_version ~ '^(hemosys-result|sirani-screening)/[0-9]+\.[0-9]+$'
  );

-- 4) RPC v2 — implementasi private.
create function private.submit_screening_v2(
  p_user_id uuid,
  p_questionnaire_version text,
  p_ruleset_version text,
  p_client_request_id uuid,
  p_answers jsonb,
  p_engine_version text,
  p_contract_version text,
  p_result jsonb
) returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_session_id uuid;
  v_scope text;
begin
  if p_user_id is null then
    raise exception 'p_user_id wajib ada' using errcode = 'check_violation';
  end if;
  if p_client_request_id is null then
    raise exception 'client_request_id wajib ada' using errcode = 'check_violation';
  end if;
  if p_questionnaire_version is null or btrim(p_questionnaire_version) = '' then
    raise exception 'questionnaire_version tidak valid' using errcode = 'check_violation';
  end if;
  if p_ruleset_version is null or btrim(p_ruleset_version) = '' then
    raise exception 'ruleset_version tidak valid' using errcode = 'check_violation';
  end if;
  if p_engine_version is null or btrim(p_engine_version) = '' then
    raise exception 'engine_version tidak valid' using errcode = 'check_violation';
  end if;
  if p_contract_version is distinct from 'sirani-screening/2.0' then
    raise exception 'contract_version tidak didukung' using errcode = 'check_violation';
  end if;

  -- Answers: rows array berisi object {question_id, question_number, ...}.
  if jsonb_typeof(p_answers) is distinct from 'object'
     or jsonb_typeof(p_answers -> 'rows') is distinct from 'array' then
    raise exception 'p_answers.rows harus array' using errcode = 'check_violation';
  end if;
  if jsonb_array_length(p_answers -> 'rows') > 30 then
    raise exception 'jawaban maksimal 30' using errcode = 'check_violation';
  end if;
  if exists (
    select 1 from jsonb_array_elements(p_answers -> 'rows') as item
    where jsonb_typeof(item) is distinct from 'object'
       or coalesce(item ->> 'question_id', '') = ''
       or coalesce(item ->> 'question_number', '') !~ '^[0-9]+$'
       or (item ->> 'question_number')::int not between 1 and 30
  ) then
    raise exception 'baris jawaban tidak valid' using errcode = 'check_violation';
  end if;
  if (
    select count(distinct item ->> 'question_id')
    from jsonb_array_elements(p_answers -> 'rows') as item
  ) <> jsonb_array_length(p_answers -> 'rows') then
    raise exception 'question_id duplikat' using errcode = 'check_violation';
  end if;
  if (
    select count(distinct (item ->> 'question_number')::int)
    from jsonb_array_elements(p_answers -> 'rows') as item
  ) <> jsonb_array_length(p_answers -> 'rows') then
    raise exception 'question_number duplikat' using errcode = 'check_violation';
  end if;

  -- Result v2.
  if jsonb_typeof(p_result) is distinct from 'object' then
    raise exception 'p_result harus object' using errcode = 'check_violation';
  end if;
  if not (
    p_result ? 'contract_version'
    and p_result ? 'scope'
    and p_result ? 'factors_to_consider'
    and p_result ? 'education'
    and p_result ? 'follow_up'
    and p_result ? 'evidence'
    and p_result ? 'notes'
  ) then
    raise exception 'p_result kehilangan field wajib' using errcode = 'check_violation';
  end if;
  if p_result ->> 'contract_version' is distinct from 'sirani-screening/2.0' then
    raise exception 'contract_version hasil tidak didukung' using errcode = 'check_violation';
  end if;
  if p_result ? 'score' or p_result ? 'risk' or p_result ? 'category'
     or p_result ? 'diagnosis' then
    raise exception 'hasil v2 tidak boleh memuat skor/kategori risiko/diagnosis'
      using errcode = 'check_violation';
  end if;
  v_scope := p_result ->> 'scope';
  if v_scope is null or v_scope not in ('in_scope', 'out_of_scope') then
    raise exception 'scope tidak valid' using errcode = 'check_violation';
  end if;
  if jsonb_typeof(p_result -> 'factors_to_consider') is distinct from 'array'
     or jsonb_typeof(p_result -> 'education') is distinct from 'array'
     or jsonb_typeof(p_result -> 'follow_up') is distinct from 'array'
     or jsonb_typeof(p_result -> 'evidence') is distinct from 'array'
     or jsonb_typeof(p_result -> 'notes') is distinct from 'array' then
    raise exception 'field array hasil tidak valid' using errcode = 'check_violation';
  end if;
  if exists (
    select 1 from jsonb_array_elements(p_result -> 'factors_to_consider') as f
    where jsonb_typeof(f) is distinct from 'object'
       or not (
         f ? 'factor_id' and f ? 'label' and f ? 'indicator_group'
         and f ? 'source_question_ids' and f ? 'evidence'
         and f ? 'education' and f ? 'follow_up' and f ? 'notes'
       )
       or coalesce(f ->> 'factor_id', '') = ''
       or coalesce(f ->> 'label', '') = ''
       or (f ->> 'indicator_group') not in (
         'nutrition', 'ttd', 'knowledge', 'menstruation',
         'lifestyle', 'medical_history', 'symptoms'
       )
       or jsonb_typeof(f -> 'evidence') is distinct from 'array'
       or jsonb_array_length(f -> 'evidence') = 0
       or f ? 'score' or f ? 'risk' or f ? 'category' or f ? 'diagnosis'
  ) then
    raise exception 'faktor tidak valid' using errcode = 'check_violation';
  end if;

  -- Tulis sesi + jawaban + hasil secara atomik & idempoten.
  insert into public.screening_sessions (
    user_id, questionnaire_version, ruleset_version, status, submitted_at,
    client_request_id
  )
  values (
    p_user_id, p_questionnaire_version, p_ruleset_version, 'submitted', now(),
    p_client_request_id
  )
  on conflict (user_id, client_request_id) where client_request_id is not null
  do nothing
  returning id into v_session_id;

  if v_session_id is not null then
    insert into public.screening_answers (
      session_id, question_number, question_id, sub_field, answer_code,
      answer_text, numeric_value, unit
    )
    select
      v_session_id,
      (item ->> 'question_number')::smallint,
      item ->> 'question_id',
      coalesce(item ->> 'sub_field', ''),
      nullif(item ->> 'answer_code', ''),
      nullif(item ->> 'answer_text', ''),
      case
        when coalesce(item ->> 'numeric_value', '') = '' then null
        else (item ->> 'numeric_value')::numeric
      end,
      nullif(item ->> 'unit', '')
    from jsonb_array_elements(p_answers -> 'rows') as item
    where coalesce(item ->> 'answer_text', '') <> ''
       or coalesce(item ->> 'answer_code', '') <> ''
       or coalesce(item ->> 'numeric_value', '') <> '';

    insert into public.screening_results (
      session_id, engine_version, ruleset_version, contract_version, result
    )
    values (
      v_session_id, p_engine_version, p_ruleset_version, p_contract_version,
      p_result
    );
  else
    select id into v_session_id
    from public.screening_sessions
    where user_id = p_user_id
      and client_request_id = p_client_request_id;
  end if;

  if v_session_id is null then
    raise exception 'gagal menentukan sesi skrining' using errcode = 'internal_error';
  end if;

  return v_session_id;
end;
$$;

revoke all on function private.submit_screening_v2(
  uuid, text, text, uuid, jsonb, text, text, jsonb
) from public;

comment on function private.submit_screening_v2(
  uuid, text, text, uuid, jsonb, text, text, jsonb
) is
  'Menyimpan sesi + 30 jawaban (question_id stabil) + hasil v2 secara atomik dan idempoten.';

-- 5) Wrapper publik terbatas (service_role).
create function public.submit_screening_v2(
  p_user_id uuid,
  p_questionnaire_version text,
  p_ruleset_version text,
  p_client_request_id uuid,
  p_answers jsonb,
  p_engine_version text,
  p_contract_version text,
  p_result jsonb
) returns uuid
language sql
security definer
set search_path = ''
as $$
  select private.submit_screening_v2(
    p_user_id,
    p_questionnaire_version,
    p_ruleset_version,
    p_client_request_id,
    p_answers,
    p_engine_version,
    p_contract_version,
    p_result
  );
$$;

revoke all on function public.submit_screening_v2(
  uuid, text, text, uuid, jsonb, text, text, jsonb
) from public;
grant execute on function public.submit_screening_v2(
  uuid, text, text, uuid, jsonb, text, text, jsonb
) to service_role;

comment on function public.submit_screening_v2(
  uuid, text, text, uuid, jsonb, text, text, jsonb
) is
  'Wrapper RPC v2 terbatas untuk service_role.';

-- 6) Verifikasi migrasi.
do $$
begin
  if to_regprocedure(
    'public.submit_screening_v2(uuid,text,text,uuid,jsonb,text,text,jsonb)'
  ) is null then
    raise exception 'wrapper RPC v2 tidak ada';
  end if;
  if to_regprocedure(
    'private.submit_screening_v2(uuid,text,text,uuid,jsonb,text,text,jsonb)'
  ) is null then
    raise exception 'implementasi private RPC v2 tidak ada';
  end if;
  if not has_function_privilege(
    'service_role',
    'public.submit_screening_v2(uuid,text,text,uuid,jsonb,text,text,jsonb)',
    'execute'
  ) then
    raise exception 'service_role tidak punya EXECUTE RPC v2';
  end if;
  if has_function_privilege(
    'anon',
    'public.submit_screening_v2(uuid,text,text,uuid,jsonb,text,text,jsonb)',
    'execute'
  ) or has_function_privilege(
    'authenticated',
    'public.submit_screening_v2(uuid,text,text,uuid,jsonb,text,text,jsonb)',
    'execute'
  ) then
    raise exception 'RPC v2 terekspos ke role klien';
  end if;
  raise notice 'PASS 0014: skema & RPC v2 siap (aditif)';
end $$;

commit;