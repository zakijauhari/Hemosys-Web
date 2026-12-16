-- HEMOSYS — 0009: kontrak hasil skrining + RPC atomik
--
-- Additive:
--   * kolom result/contract_version/ruleset_version (nullable untuk baris lama);
--   * RPC public.submit_screening_with_result + private implementation;
--   * validasi struktural hasil di database (bukan rule engine klinis).
--
-- Tidak mengubah RPC lama, RLS, atau grant tabel. Baris lama tanpa hasil tetap
-- valid; tidak ada backfill.

begin;

-- ============================================================
-- 1. Kolom hasil
-- ============================================================
alter table public.screening_results
  add column result jsonb,
  add column contract_version text,
  add column ruleset_version text;

comment on column public.screening_results.result is
  'Hasil rule engine persis kontrak Stage 6.3.3. NULL untuk baris lama tanpa hasil.';
comment on column public.screening_results.contract_version is
  'Versi kontrak hasil, mis. hemosys-result/1.0. NULL untuk baris lama.';
comment on column public.screening_results.ruleset_version is
  'Versi ruleset yang dipakai. NULL untuk baris lama.';

alter table public.screening_results
  add constraint screening_results_result_object_shape
    check (result is null or jsonb_typeof(result) = 'object'),
  add constraint screening_results_contract_version_length
    check (contract_version is null
      or char_length(contract_version) between 1 and 40),
  add constraint screening_results_contract_version_format
    check (contract_version is null
      or contract_version ~ '^hemosys-result/[0-9]+\.[0-9]+$'),
  add constraint screening_results_ruleset_version_length
    check (ruleset_version is null
      or char_length(ruleset_version) between 1 and 40),
  add constraint screening_results_version_triple
    check (
      (result is null and contract_version is null and ruleset_version is null)
      or
      (result is not null and contract_version is not null
        and ruleset_version is not null)
    );

-- ============================================================
-- 2. RPC baru: private implementation
-- ============================================================
create function private.submit_screening_with_result(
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
  v_data_status text;
  v_summary text;
  v_hb_assessment text;
  v_follow_up text;
  v_finding_codes text[] := array[
    'reported_symptom_cluster',
    'reported_frequent_fatigue',
    'reported_frequent_low_energy',
    'reported_frequent_dizziness_or_headache',
    'reported_frequent_concentration_difficulty',
    'lower_reported_animal_protein_frequency',
    'lower_reported_vegetable_or_fruit_frequency',
    'reported_dietary_risk_pattern',
    'reported_frequent_tea_coffee_near_meals',
    'reported_irregular_menstruation',
    'reported_heavier_or_longer_menstruation',
    'reported_never_received_ttd',
    'reported_ttd_adherence_gap'
  ];
  v_warning_codes text[] := array[
    'menstruation_consistency_warning',
    'ttd_consistency_warning',
    'hb_consistency_warning'
  ];
  v_in_scope_data text[] := array[
    'ready', 'insufficient', 'contradictory_warning'
  ];
  v_in_scope_summary text[] := array[
    'insufficient_data', 'no_specific_findings', 'findings_reported'
  ];
  v_in_scope_hb text[] := array[
    'not_available', 'invalid', 'unverified',
    'at_or_above_reference', 'below_reference_mild',
    'below_reference_moderate', 'below_reference_severe'
  ];
  v_in_scope_follow_up text[] := array[
    'general_education', 'discuss_with_health_worker',
    'clinical_assessment_recommended'
  ];
begin
  -- Argumen wajib.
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
  if p_contract_version is distinct from 'hemosys-result/1.0' then
    raise exception 'contract_version tidak didukung' using errcode = 'check_violation';
  end if;

  -- Answers: objek dengan array rows berisi objek.
  if jsonb_typeof(p_answers) is distinct from 'object' then
    raise exception 'p_answers harus object' using errcode = 'check_violation';
  end if;
  if jsonb_typeof(p_answers -> 'rows') is distinct from 'array' then
    raise exception 'p_answers.rows harus array' using errcode = 'check_violation';
  end if;
  if exists (
    select 1
    from jsonb_array_elements(p_answers -> 'rows') as item
    where jsonb_typeof(item) is distinct from 'object'
  ) then
    raise exception 'p_answers.rows harus berisi object' using errcode = 'check_violation';
  end if;

  -- Result: objek dengan delapan field wajib.
  if jsonb_typeof(p_result) is distinct from 'object' then
    raise exception 'p_result harus object' using errcode = 'check_violation';
  end if;
  if not (
    p_result ? 'scope_status'
    and p_result ? 'data_status'
    and p_result ? 'screening_summary'
    and p_result ? 'hb_assessment'
    and p_result ? 'pregnancy_status'
    and p_result ? 'findings'
    and p_result ? 'consistency_warnings'
    and p_result ? 'follow_up'
  ) then
    raise exception 'p_result kehilangan field wajib' using errcode = 'check_violation';
  end if;
  if jsonb_typeof(p_result -> 'findings') is distinct from 'array'
     or jsonb_typeof(p_result -> 'consistency_warnings') is distinct from 'array' then
    raise exception 'findings/consistency_warnings harus array' using errcode = 'check_violation';
  end if;
  if exists (
    select 1
    from jsonb_array_elements(p_result -> 'findings') as finding
    where jsonb_typeof(finding) is distinct from 'string'
  ) or exists (
    select 1
    from jsonb_array_elements(p_result -> 'consistency_warnings') as warning
    where jsonb_typeof(warning) is distinct from 'string'
  ) then
    raise exception 'findings/consistency_warnings harus berisi string' using errcode = 'check_violation';
  end if;
  if exists (
    select 1
    from jsonb_array_elements_text(p_result -> 'findings') as finding
    where finding <> all (v_finding_codes)
  ) then
    raise exception 'kode findings tidak dikenal' using errcode = 'check_violation';
  end if;
  if exists (
    select 1
    from jsonb_array_elements_text(p_result -> 'consistency_warnings') as warning
    where warning <> all (v_warning_codes)
  ) then
    raise exception 'kode consistency_warnings tidak dikenal' using errcode = 'check_violation';
  end if;

  v_scope := p_result ->> 'scope_status';
  if v_scope is null or v_scope not in ('in_scope', 'out_of_scope') then
    raise exception 'scope_status tidak valid' using errcode = 'check_violation';
  end if;
  if p_result ->> 'pregnancy_status' is distinct from 'not_assessed' then
    raise exception 'pregnancy_status harus not_assessed' using errcode = 'check_violation';
  end if;

  if v_scope = 'out_of_scope' then
    if p_result ->> 'data_status' is distinct from 'not_assessed'
       or p_result ->> 'screening_summary' is distinct from 'not_applicable'
       or p_result ->> 'hb_assessment' is distinct from 'not_assessed'
       or p_result ->> 'follow_up' is distinct from 'not_applicable'
       or jsonb_array_length(p_result -> 'findings') <> 0
       or jsonb_array_length(p_result -> 'consistency_warnings') <> 0 then
      raise exception 'kombinasi out_of_scope tidak valid' using errcode = 'check_violation';
    end if;
  else
    v_data_status := p_result ->> 'data_status';
    v_summary := p_result ->> 'screening_summary';
    v_hb_assessment := p_result ->> 'hb_assessment';
    v_follow_up := p_result ->> 'follow_up';

    if v_data_status is null or not (v_data_status = any (v_in_scope_data)) then
      raise exception 'data_status tidak valid' using errcode = 'check_violation';
    end if;
    if v_summary is null or not (v_summary = any (v_in_scope_summary)) then
      raise exception 'screening_summary tidak valid' using errcode = 'check_violation';
    end if;
    if v_hb_assessment is null or not (v_hb_assessment = any (v_in_scope_hb)) then
      raise exception 'hb_assessment tidak valid' using errcode = 'check_violation';
    end if;
    if v_follow_up is null or not (v_follow_up = any (v_in_scope_follow_up)) then
      raise exception 'follow_up tidak valid' using errcode = 'check_violation';
    end if;
  end if;

  -- Tulis sesi + jawaban + hasil dalam satu transaksi.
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
      session_id, question_number, sub_field, answer_code, answer_text,
      numeric_value, unit
    )
    select
      v_session_id,
      (item ->> 'question_number')::smallint,
      coalesce(item ->> 'sub_field', ''),
      nullif(item ->> 'answer_code', ''),
      nullif(item ->> 'answer_text', ''),
      case
        when item ->> 'numeric_value' is null then null
        else (item ->> 'numeric_value')::numeric
      end,
      nullif(item ->> 'unit', '')
    from jsonb_array_elements(p_answers -> 'rows') as item;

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
    raise exception 'gagal menentukan sesi skrining'
      using errcode = 'internal_error';
  end if;

  return v_session_id;
end;
$$;

revoke all on function private.submit_screening_with_result(
  uuid, text, text, uuid, jsonb, text, text, jsonb
) from public;

comment on function private.submit_screening_with_result(
  uuid, text, text, uuid, jsonb, text, text, jsonb
) is
  'Menyimpan sesi submitted + jawaban + hasil rule engine secara atomik dan idempoten per (user_id, client_request_id).';

-- ============================================================
-- 3. RPC baru: wrapper publik terbatas
-- ============================================================
create function public.submit_screening_with_result(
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
  select private.submit_screening_with_result(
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

revoke all on function public.submit_screening_with_result(
  uuid, text, text, uuid, jsonb, text, text, jsonb
) from public;
grant execute on function public.submit_screening_with_result(
  uuid, text, text, uuid, jsonb, text, text, jsonb
) to service_role;

comment on function public.submit_screening_with_result(
  uuid, text, text, uuid, jsonb, text, text, jsonb
) is
  'Wrapper RPC terbatas untuk service_role; delegasi ke private.submit_screening_with_result.';

-- ============================================================
-- 4. Verifikasi migrasi
-- ============================================================
do $$
declare
  v_count int;
begin
  -- Kolom baru harus ada dan nullable.
  select count(*) into v_count
  from information_schema.columns
  where table_schema = 'public'
    and table_name = 'screening_results'
    and column_name in ('result', 'contract_version', 'ruleset_version');
  if v_count <> 3 then
    raise exception 'kolom hasil baru tidak lengkap (%)', v_count;
  end if;

  if exists (
    select 1
    from information_schema.columns
    where table_schema = 'public'
      and table_name = 'screening_results'
      and column_name in ('result', 'contract_version', 'ruleset_version')
      and is_nullable <> 'YES'
  ) then
    raise exception 'kolom hasil baru harus nullable';
  end if;

  if exists (
    select 1
    from information_schema.columns
    where table_schema = 'public'
      and table_name = 'screening_results'
      and column_name = 'engine_version'
      and is_nullable <> 'NO'
  ) then
    raise exception 'engine_version harus tetap NOT NULL';
  end if;

  select count(*) into v_count
  from pg_constraint
  where conname in (
    'screening_results_result_object_shape',
    'screening_results_contract_version_length',
    'screening_results_contract_version_format',
    'screening_results_ruleset_version_length',
    'screening_results_version_triple'
  );
  if v_count <> 5 then
    raise exception 'constraint hasil baru tidak lengkap (%)', v_count;
  end if;

  -- RPC lama tetap ada, RPC baru ada.
  if to_regprocedure('public.submit_screening(uuid,text,text,uuid,jsonb)') is null then
    raise exception 'RPC lama hilang';
  end if;
  if to_regprocedure(
    'public.submit_screening_with_result(uuid,text,text,uuid,jsonb,text,text,jsonb)'
  ) is null then
    raise exception 'wrapper RPC baru tidak ada';
  end if;
  if to_regprocedure(
    'private.submit_screening_with_result(uuid,text,text,uuid,jsonb,text,text,jsonb)'
  ) is null then
    raise exception 'implementasi private RPC baru tidak ada';
  end if;

  -- Privilege RPC: hanya service_role.
  if not has_function_privilege(
    'service_role',
    'public.submit_screening_with_result(uuid,text,text,uuid,jsonb,text,text,jsonb)',
    'execute'
  ) then
    raise exception 'service_role tidak punya EXECUTE RPC baru';
  end if;
  if has_function_privilege(
    'anon',
    'public.submit_screening_with_result(uuid,text,text,uuid,jsonb,text,text,jsonb)',
    'execute'
  ) or has_function_privilege(
    'authenticated',
    'public.submit_screening_with_result(uuid,text,text,uuid,jsonb,text,text,jsonb)',
    'execute'
  ) then
    raise exception 'RPC baru terekspos ke role klien';
  end if;
  if has_function_privilege(
    'anon',
    'private.submit_screening_with_result(uuid,text,text,uuid,jsonb,text,text,jsonb)',
    'execute'
  ) or has_function_privilege(
    'authenticated',
    'private.submit_screening_with_result(uuid,text,text,uuid,jsonb,text,text,jsonb)',
    'execute'
  ) or has_function_privilege(
    'service_role',
    'private.submit_screening_with_result(uuid,text,text,uuid,jsonb,text,text,jsonb)',
    'execute'
  ) then
    raise exception 'implementasi private RPC baru tidak boleh dieksekusi langsung';
  end if;

  -- service_role tidak boleh menulis langsung.
  if has_table_privilege('service_role', 'public.screening_results', 'insert')
     or has_table_privilege('service_role', 'public.screening_results', 'update') then
    raise exception 'service_role tidak boleh INSERT/UPDATE screening_results';
  end if;

  raise notice 'PASS 0009: kolom, constraint, RPC, dan privilege sesuai';
end $$;

commit;
