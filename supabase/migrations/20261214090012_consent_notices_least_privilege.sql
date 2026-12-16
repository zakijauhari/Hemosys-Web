begin;

revoke truncate, references, trigger
  on public.consent_notices from anon, authenticated;

do $$
begin
  if current_setting('server_version_num')::int >= 170000 then
    execute 'revoke maintain on public.consent_notices from anon, authenticated';
  end if;
end
$$;

commit;
