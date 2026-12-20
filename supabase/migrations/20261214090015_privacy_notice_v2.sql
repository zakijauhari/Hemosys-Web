begin;

-- Privacy Notice v2 release migration.
-- Additif: hanya menambah/mengaktifkan baris notice. Tidak menghapus tabel,
-- kolom, notice lama, atau consent_records; histori consent tetap utuh.
-- Idempotent dan atomik: bila verifikasi gagal, seluruh transaksi rollback.

insert into public.consent_notices (version, title, content_url, active, effective_from)
values (
  'sirani-privacy-2026-12-v2',
  'Kebijakan Privasi SIRANI (v2)',
  '/privacy',
  false,
  now()
)
on conflict (version) do update
set title = excluded.title,
    content_url = excluded.content_url;

-- Jaga agar hanya v2 yang aktif. Notice lama tetap tersimpan sebagai histori.
update public.consent_notices
set active = false
where active = true
  and version <> 'sirani-privacy-2026-12-v2';

update public.consent_notices
set active = true,
    effective_from = case when active then effective_from else now() end
where version = 'sirani-privacy-2026-12-v2';

do $$
begin
  if (select count(*) from public.consent_notices where active) <> 1 then
    raise exception 'harus tepat satu notice privasi aktif';
  end if;

  if not exists (
    select 1 from public.consent_notices
    where version = 'sirani-privacy-2026-12-v2' and active = true
  ) then
    raise exception 'notice v2 harus aktif';
  end if;

  if exists (
    select 1 from public.consent_notices
    where version <> 'sirani-privacy-2026-12-v2' and active = true
  ) then
    raise exception 'notice lama masih aktif';
  end if;

  raise notice 'PASS 0015: notice v2 aktif; notice lama non-aktif; histori consent utuh';
end $$;

commit;