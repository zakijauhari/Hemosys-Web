-- SIRANI — 0011: fondasi consent per tujuan + versi notis privasi draft.
--
-- Menambah `purpose` agar persetujuan penggunaan layanan dan pemrosesan data
-- kesehatan dapat dibedakan. Tidak mengubah data yang sudah ada selain memberi
-- default `health_data`. Tidak ada persetujuan wali yang dibuat/diverifikasi.
--
-- Notis yang di-seed adalah DRAFT untuk peninjauan institusi/hukum. Versi ini
-- harus sama dengan PRIVACY_NOTICE_VERSION di frontend.

begin;

alter table public.consent_records
  add column if not exists purpose text not null default 'health_data';

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'consent_records_purpose_check'
      and conrelid = 'public.consent_records'::regclass
  ) then
    alter table public.consent_records
      add constraint consent_records_purpose_check
      check (purpose in ('service', 'health_data', 'ai_explanation'));
  end if;
end $$;

comment on column public.consent_records.purpose is
  'Tujuan persetujuan: service (penggunaan layanan), health_data (pemrosesan data kesehatan), ai_explanation (opsional, belum diaktifkan).';

insert into public.consent_notices (version, title, content_url, active)
values (
  'sirani-privacy-2026-12-draft',
  'Kebijakan Privasi SIRANI (draft untuk peninjauan)',
  '/privacy',
  true
)
on conflict (version) do nothing;

-- Backend consent memakai service_role. Grant minimum: baca versi notis dan
-- tulis/baca catatan consent. Client tetap tidak dapat menulis consent.
grant select on public.consent_notices to service_role;
grant select, insert on public.consent_records to service_role;

commit;