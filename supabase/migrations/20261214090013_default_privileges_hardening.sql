begin;

-- Objek baru di schema public tidak boleh lagi mewarisi privilege default ke
-- role klien. Default privilege ini berasal dari platform Supabase (anon/
-- authenticated/service_role mendapat TRUNCATE/REFERENCES/TRIGGER/MAINTAIN pada
-- tabel baru), bukan dari migration kita.
--
-- Efeknya hanya pada objek yang dibuat SETELAH migration ini. Privilege objek
-- yang sudah ada tidak berubah. Aturan seterusnya: migration yang membuat tabel
-- baru di schema public wajib memberi GRANT eksplisit sesuai kebutuhan.
alter default privileges for role postgres in schema public
  revoke all on tables from anon, authenticated, service_role;

alter default privileges for role postgres in schema public
  revoke all on sequences from anon, authenticated, service_role;

commit;
