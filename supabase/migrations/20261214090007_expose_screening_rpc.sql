-- HEMOSYS — 0007: RPC submit lewat wrapper publik terbatas
--
-- PostgREST hanya mengekspos schema public. private.submit_screening tetap
-- menjadi implementasi inti; wrapper ini hanya dapat dieksekusi service_role.
-- Jangan mengekspos schema private ke PostgREST.

begin;

grant usage on schema public to service_role;

create function public.submit_screening(
  p_user_id uuid,
  p_questionnaire_version text,
  p_ruleset_version text,
  p_client_request_id uuid,
  p_answers jsonb
) returns uuid
language sql
security definer
set search_path = ''
as $$
  select private.submit_screening(
    p_user_id,
    p_questionnaire_version,
    p_ruleset_version,
    p_client_request_id,
    p_answers
  );
$$;

revoke all on function public.submit_screening(uuid, text, text, uuid, jsonb)
  from public;
grant execute on function public.submit_screening(uuid, text, text, uuid, jsonb)
  to service_role;

comment on function public.submit_screening(uuid, text, text, uuid, jsonb) is
  'Wrapper RPC terbatas untuk service_role; delegasi ke private.submit_screening.';

commit;