begin;

-- Persistensi penjelasan AI V2:
-- - satu baris per hasil + versi prompt (upsert aman untuk panggilan berulang)
-- - service_role boleh menulis penjelasan; client tetap hanya boleh membaca
create unique index if not exists screening_explanations_result_prompt_uidx
  on public.screening_explanations (result_id, prompt_version);

grant select, insert, update on public.screening_explanations to service_role;

commit;