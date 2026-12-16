-- SIRANI — 0010: jadwal checklist TTD yang dapat diatur pengguna.
--
-- Menambah metadata jadwal dan memperkuat integritas relasi log⇄jadwal tanpa
-- menghapus/mengubah log historis. Baris lama memakai tanggal kalender WIB dari
-- created_at sebagai start_date (lihat backfill di bawah).

begin;

-- ============================================================
-- 1. Kolom jadwal baru
-- ============================================================
alter table public.ttd_schedules
  add column if not exists start_date date,
  add column if not exists preferred_time time,
  add column if not exists instructions text;

-- Backfill memakai kalender Asia/Jakarta (WIB), bukan timezone sesi database,
-- agar tidak menggeser hari untuk baris yang dibuat 00:00–06:59 WIB.
update public.ttd_schedules
set start_date = (created_at at time zone 'Asia/Jakarta')::date
where start_date is null;

alter table public.ttd_schedules
  alter column start_date set not null;

-- Default juga memakai kalender WIB agar konsisten bila server berjalan di UTC.
alter table public.ttd_schedules
  alter column start_date set default ((now() at time zone 'Asia/Jakarta')::date);

alter table public.ttd_schedules
  add constraint ttd_schedules_instructions_length
  check (instructions is null or char_length(instructions) <= 280);

comment on column public.ttd_schedules.start_date is
  'Tanggal mulai periode checklist (kalender Asia/Jakarta); bukan tanggal diagnosis.';
comment on column public.ttd_schedules.preferred_time is
  'Waktu konsumsi opsional dari arahan pengguna/tenaga kesehatan.';
comment on column public.ttd_schedules.instructions is
  'Instruksi opsional dari tenaga kesehatan; bukan dosis yang dibuat aplikasi.';

-- ============================================================
-- 2. Integritas relasi log ⇄ jadwal (berlaku juga bagi service_role)
-- ============================================================
-- Constraint deklaratif (tanpa trigger): kunci gabungan (schedule_id, user_id)
-- merujuk ke pasangan (id, user_id) jadwal.
--   * MATCH SIMPLE: bila schedule_id NULL, constraint tidak diperiksa
--     (sesuai desain schedule_id boleh NULL).
--   * ON DELETE SET NULL (schedule_id) [PostgreSQL 15+]: saat jadwal dihapus,
--     hanya schedule_id yang dikosongkan; user_id & logged_date log tetap.
-- FK tetap ditegakkan meski RLS dilewati (mis. service_role), sehingga log
-- tidak dapat merujuk jadwal milik pengguna lain.
alter table public.ttd_schedules
  add constraint ttd_schedules_id_user_unique unique (id, user_id);

-- Gagal dengan pesan jelas bila sudah ada data yang melanggar (seharusnya tidak
-- ada karena RLS/backend menolaknya), alih-alih error constraint yang buram.
do $$
begin
  if exists (
    select 1
    from public.ttd_logs l
    join public.ttd_schedules s on s.id = l.schedule_id
    where l.schedule_id is not null
      and s.user_id <> l.user_id
  ) then
    raise exception 'Ada log TTD yang merujuk jadwal pengguna lain; bersihkan dulu sebelum constraint owner ditambahkan';
  end if;
end $$;

alter table public.ttd_logs
  drop constraint if exists ttd_logs_schedule_id_fkey;

alter table public.ttd_logs
  add constraint ttd_logs_schedule_owner_fk
  foreign key (schedule_id, user_id)
  references public.ttd_schedules (id, user_id)
  match simple
  on delete set null (schedule_id);

-- ============================================================
-- 3. Grant least-privilege untuk backend (service_role)
-- ============================================================
-- Backend hanya: SELECT/INSERT/UPDATE jadwal, dan SELECT/INSERT/UPDATE/DELETE
-- log. Tanpa DELETE jadwal (tidak ada endpoint hapus jadwal).
grant select, insert, update on public.ttd_schedules to service_role;
grant select, insert, update, delete on public.ttd_logs to service_role;

-- ============================================================
-- 4. Verifikasi
-- ============================================================
do $$
declare
  v_bad text;
begin
  if not exists (
    select 1 from information_schema.columns
    where table_schema = 'public'
      and table_name = 'ttd_schedules'
      and column_name in ('start_date', 'preferred_time', 'instructions')
    having count(*) = 3
  ) then
    raise exception 'Kolom jadwal TTD belum lengkap';
  end if;

  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public'
      and table_name = 'ttd_schedules'
      and column_name = 'start_date'
      and is_nullable = 'YES'
  ) then
    raise exception 'ttd_schedules.start_date harus NOT NULL';
  end if;

  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.ttd_logs'::regclass
      and conname = 'ttd_logs_unique_daily'
  ) then
    raise exception 'Constraint unik harian ttd_logs hilang';
  end if;

  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.ttd_schedules'::regclass
      and conname = 'ttd_schedules_id_user_unique'
  ) then
    raise exception 'Constraint unik (id, user_id) ttd_schedules hilang';
  end if;

  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.ttd_logs'::regclass
      and conname = 'ttd_logs_schedule_owner_fk'
  ) then
    raise exception 'Foreign key pemilik jadwal ttd_logs hilang';
  end if;

  select string_agg(c.relname, ', ' order by c.relname) into v_bad
  from pg_class c
  join pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'public'
    and c.relname in ('ttd_schedules', 'ttd_logs')
    and not c.relrowsecurity;
  if v_bad is not null then
    raise exception 'RLS tidak aktif pada tabel: %', v_bad;
  end if;

  -- service_role: jadwal tanpa DELETE; log penuh.
  if not has_table_privilege('service_role', 'public.ttd_schedules', 'select')
     or not has_table_privilege('service_role', 'public.ttd_schedules', 'insert')
     or not has_table_privilege('service_role', 'public.ttd_schedules', 'update')
     or has_table_privilege('service_role', 'public.ttd_schedules', 'delete')
     or not has_table_privilege('service_role', 'public.ttd_logs', 'select')
     or not has_table_privilege('service_role', 'public.ttd_logs', 'insert')
     or not has_table_privilege('service_role', 'public.ttd_logs', 'update')
     or not has_table_privilege('service_role', 'public.ttd_logs', 'delete') then
    raise exception 'Grant service_role untuk tabel TTD tidak sesuai least privilege';
  end if;

  if has_table_privilege('anon', 'public.ttd_schedules', 'select')
     or has_table_privilege('anon', 'public.ttd_schedules', 'insert')
     or has_table_privilege('anon', 'public.ttd_schedules', 'update')
     or has_table_privilege('anon', 'public.ttd_schedules', 'delete')
     or has_table_privilege('anon', 'public.ttd_logs', 'select')
     or has_table_privilege('anon', 'public.ttd_logs', 'insert')
     or has_table_privilege('anon', 'public.ttd_logs', 'update')
     or has_table_privilege('anon', 'public.ttd_logs', 'delete') then
    raise exception 'anon tidak boleh memiliki akses langsung ke tabel TTD';
  end if;

  raise notice 'PASS ttd: kolom, RLS, constraint, FK owner, dan grant service_role';
end $$;

commit;
