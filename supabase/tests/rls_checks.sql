-- HEMOSYS — verifikasi RLS (skenario pengguna & admin), versi 0007
--
-- Jalankan di database yang sudah dimigrasikan:
--   * Supabase SQL Editor (berjalan sebagai postgres), atau
--   * `npm run check:db` (PGlite lokal, otomatis).
--
-- Prasyarat manual: siapkan 4 akun uji lewat Supabase Auth lalu ganti UUID
-- di bawah. Akun harus sudah punya profil (dibuat otomatis oleh trigger).
-- Jangan gunakan data responden asli.
--
-- Script membuat data uji lalu ROLLBACK. Jika ada FAIL, script berhenti.

begin;

-- GANTI dengan UUID akun uji milikmu (mode manual).
select set_config('hemosys.user_a', '00000000-0000-4000-8000-00000000000a', true);
select set_config('hemosys.user_b', '00000000-0000-4000-8000-00000000000b', true);
select set_config('hemosys.user_c', '00000000-0000-4000-8000-00000000000c', true);
select set_config('hemosys.user_d', '00000000-0000-4000-8000-00000000000d', true);

-- ============================================================
-- Setup sebagai pemilik DB (mensimulasikan server/service role)
-- ============================================================
insert into public.user_roles (user_id, role)
values
  (current_setting('hemosys.user_c')::uuid, 'admin'),
  (current_setting('hemosys.user_d')::uuid, 'super_admin')
on conflict do nothing;

insert into public.admin_audit_logs (admin_user_id, action, resource_type)
values (current_setting('hemosys.user_c')::uuid, 'test_seed_audit', 'screening_session');

insert into public.consent_notices (version, title)
values ('notice-uji-1', 'Notis uji (bukan notis final)');

insert into public.consent_records
  (user_id, notice_version, status, actor_type, consent_method, evidence_ref, age_band_at_consent)
values
  (current_setting('hemosys.user_a')::uuid, 'notice-uji-1', 'granted',
   'guardian', 'offline_school', 'bukti-uji-001', '12-15');

-- Age band dan permintaan penghapusan: seed lewat jalur server (service role).
insert into public.profile_age_bands (user_id, age_band)
values (current_setting('hemosys.user_a')::uuid, '12_15');

insert into public.account_deletion_requests (user_id, reason_code)
values (current_setting('hemosys.user_a')::uuid, 'privacy');

-- Trigger profil: metadata jahat tidak boleh menggagalkan signup.
do $$
declare
  v_name text;
begin
  insert into auth.users (id, email, raw_user_meta_data)
  values (
    '00000000-0000-4000-8000-00000000000e', 'uji-e@contoh.test',
    jsonb_build_object('display_name', '   ' || repeat('x', 120) || '   ')
  );
  select display_name into v_name from public.profiles
  where id = '00000000-0000-4000-8000-00000000000e';
  if v_name is distinct from repeat('x', 80) then
    raise exception 'FAIL trigger: display_name tidak di-trim/dibatasi (%)', v_name;
  end if;

  insert into auth.users (id, email, raw_user_meta_data)
  values (
    '00000000-0000-4000-8000-00000000000f', 'uji-f@contoh.test',
    jsonb_build_object('display_name', '   ')
  );
  select display_name into v_name from public.profiles
  where id = '00000000-0000-4000-8000-00000000000f';
  if v_name is not null then
    raise exception 'FAIL trigger: display_name spasi harus jadi null';
  end if;

  raise notice 'PASS setup: trigger display_name aman';
end $$;

-- Consent: FK notis & metode dibatasi; metadata audit dibatasi.
do $$
begin
  begin
    insert into public.consent_records
      (user_id, notice_version, status, actor_type, consent_method)
    values (current_setting('hemosys.user_a')::uuid, 'notice-tak-ada',
            'granted', 'self', 'digital');
    raise exception 'FAIL consent: versi notis tak dikenal diterima';
  exception when foreign_key_violation then null;
  end;

  begin
    insert into public.consent_records
      (user_id, notice_version, status, actor_type, consent_method)
    values (current_setting('hemosys.user_a')::uuid, 'notice-uji-1',
            'granted', 'self', 'bebas');
    raise exception 'FAIL consent: metode consent tidak valid diterima';
  exception when check_violation then null;
  end;

  begin
    insert into public.consent_records
      (user_id, notice_version, status, actor_type, consent_method, purpose)
    values (current_setting('hemosys.user_a')::uuid, 'notice-uji-1',
            'granted', 'self', 'digital', 'marketing');
    raise exception 'FAIL consent: purpose tidak valid diterima';
  exception when check_violation then null;
  end;

  begin
    insert into public.admin_audit_logs
      (admin_user_id, action, resource_type, metadata)
    values (current_setting('hemosys.user_c')::uuid, 'test', 'x',
            '{"display_name": "Bocor"}'::jsonb);
    raise exception 'FAIL audit: metadata berisi PII diterima';
  exception when check_violation then null;
  end;

  begin
    insert into public.admin_audit_logs
      (admin_user_id, action, resource_type, metadata)
    values (current_setting('hemosys.user_c')::uuid, 'test', 'x',
            '{"page": {"nested": true}}'::jsonb);
    raise exception 'FAIL audit: metadata non-skalar diterima';
  exception when check_violation then null;
  end;

  insert into public.admin_audit_logs
    (admin_user_id, action, resource_type, metadata)
  values (current_setting('hemosys.user_c')::uuid, 'test', 'x',
          '{"page": 1, "page_size": 20}'::jsonb);

  begin
    insert into public.profile_age_bands (user_id, age_band)
    values (current_setting('hemosys.user_b')::uuid, 'anak');
    raise exception 'FAIL age_band: nilai di luar daftar diterima';
  exception when check_violation then null;
  end;

  begin
    insert into public.account_deletion_requests (user_id, reason_code)
    values (current_setting('hemosys.user_a')::uuid, 'privacy');
    raise exception 'FAIL deletion: dua permintaan pending untuk satu pengguna diterima';
  exception when unique_violation then null;
  end;

  begin
    insert into public.account_deletion_requests (user_id, reason_code)
    values (current_setting('hemosys.user_b')::uuid, 'bebas');
    raise exception 'FAIL deletion: reason_code tidak valid diterima';
  exception when check_violation then null;
  end;

  raise notice 'PASS setup: consent FK/check, audit allowlist, age_band & deletion constraint';
end $$;

-- Helper role tidak lagi di public (tidak terekspos RPC).
do $$
begin
  if to_regprocedure('public.is_admin()') is not null
     or to_regprocedure('public.has_role(text[])') is not null
     or to_regprocedure('public.is_super_admin()') is not null then
    raise exception 'FAIL helper: fungsi role masih ada di schema public';
  end if;
  if to_regprocedure('private.is_admin()') is null
     or to_regprocedure('private.has_role(text[])') is null then
    raise exception 'FAIL helper: fungsi private hilang';
  end if;
end $$;

-- ============================================================
-- Pengguna B (biasa): buat sesi draft + jadwal TTD miliknya
-- ============================================================
select set_config(
  'request.jwt.claims',
  json_build_object('sub', current_setting('hemosys.user_b'), 'role', 'authenticated')::text,
  true
);
set local role authenticated;

do $$
declare
  v_id uuid;
begin
  insert into public.screening_sessions (user_id, ruleset_version)
  values (current_setting('hemosys.user_b')::uuid, '0.1-draft-test')
  returning id into v_id;
  perform set_config('hemosys.sess_b', v_id::text, true);

  insert into public.ttd_schedules (user_id, preferred_day)
  values (current_setting('hemosys.user_b')::uuid, 1)
  returning id into v_id;
  perform set_config('hemosys.sched_b', v_id::text, true);

  raise notice 'PASS B: membuat sesi & jadwal milik sendiri';
end $$;

reset role;

-- ============================================================
-- Pengguna A (biasa): isolasi data & larangan eskalasi
-- ============================================================
select set_config(
  'request.jwt.claims',
  json_build_object('sub', current_setting('hemosys.user_a'), 'role', 'authenticated')::text,
  true
);
set local role authenticated;

do $$
declare
  v_n int;
  v_id uuid;
begin
  -- profil sendiri terlihat, profil orang lain tidak
  select count(*) into v_n from public.profiles
  where id = current_setting('hemosys.user_a')::uuid;
  if v_n <> 1 then raise exception 'FAIL A: profil sendiri tidak terlihat (%)', v_n; end if;

  select count(*) into v_n from public.profiles
  where id = current_setting('hemosys.user_b')::uuid;
  if v_n <> 0 then raise exception 'FAIL A: profil orang lain terlihat (%)', v_n; end if;

  update public.profiles set display_name = 'Pengguna A (uji)'
  where id = current_setting('hemosys.user_a')::uuid;
  get diagnostics v_n = row_count;
  if v_n <> 1 then raise exception 'FAIL A: update profil sendiri gagal'; end if;

  update public.profiles set display_name = 'Dijajah'
  where id = current_setting('hemosys.user_b')::uuid;
  get diagnostics v_n = row_count;
  if v_n <> 0 then raise exception 'FAIL A: update profil orang lain berhasil'; end if;

  -- sesi sendiri: draft -> jawaban -> submit
  insert into public.screening_sessions (user_id, ruleset_version)
  values (current_setting('hemosys.user_a')::uuid, '0.1-draft-test')
  returning id into v_id;
  perform set_config('hemosys.sess_a', v_id::text, true);

  begin
    insert into public.screening_sessions (user_id, ruleset_version)
    values (current_setting('hemosys.user_b')::uuid, '0.1-draft-test');
    raise exception 'FAIL A: insert sesi untuk pengguna lain diizinkan';
  exception when insufficient_privilege then null;
  end;

  insert into public.screening_answers (session_id, question_number, answer_code)
  values (current_setting('hemosys.sess_a')::uuid, 4, 'often');

  begin
    insert into public.screening_answers (session_id, question_number, answer_code)
    values (current_setting('hemosys.sess_b')::uuid, 4, 'often');
    raise exception 'FAIL A: insert jawaban ke sesi pengguna lain diizinkan';
  exception when insufficient_privilege then null;
  end;

  update public.screening_sessions
  set status = 'submitted', submitted_at = now()
  where id = current_setting('hemosys.sess_a')::uuid;
  get diagnostics v_n = row_count;
  if v_n <> 1 then raise exception 'FAIL A: submit sesi sendiri gagal'; end if;

  begin
    insert into public.screening_answers (session_id, question_number, answer_code)
    values (current_setting('hemosys.sess_a')::uuid, 5, 'often');
    raise exception 'FAIL A: jawaban masih bisa ditulis setelah submit';
  exception when insufficient_privilege then null;
  end;

  update public.screening_sessions set status = 'processed'
  where id = current_setting('hemosys.sess_a')::uuid;
  get diagnostics v_n = row_count;
  if v_n <> 0 then raise exception 'FAIL A: sesi ter-submit masih bisa diubah'; end if;

  select count(*) into v_n from public.screening_sessions
  where user_id = current_setting('hemosys.user_b')::uuid;
  if v_n <> 0 then raise exception 'FAIL A: sesi pengguna lain terlihat (%)', v_n; end if;

  -- consent: baca milik sendiri; client TIDAK boleh menulis consent apa pun
  select count(*) into v_n from public.consent_records;
  if v_n <> 1 then raise exception 'FAIL A: consent sendiri tidak terlihat (%)', v_n; end if;

  begin
    insert into public.consent_records
      (user_id, notice_version, status, actor_type, consent_method)
    values (current_setting('hemosys.user_a')::uuid, 'notice-uji-1',
            'granted', 'guardian', 'digital');
    raise exception 'FAIL A: client bisa mengklaim consent/consent wali';
  exception when insufficient_privilege then null;
  end;

  -- eskalasi role dilarang
  begin
    insert into public.user_roles (user_id, role)
    values (current_setting('hemosys.user_a')::uuid, 'admin');
    raise exception 'FAIL A: pengguna bisa memberi role admin ke dirinya';
  exception when insufficient_privilege then null;
  end;

  select count(*) into v_n from public.user_roles;
  if v_n <> 0 then raise exception 'FAIL A: role pengguna lain terlihat (%)', v_n; end if;

  -- TTD: jadwal & log sendiri; tidak boleh merujuk jadwal orang lain
  insert into public.ttd_schedules
    (user_id, preferred_day, start_date, preferred_time, instructions)
  values (current_setting('hemosys.user_a')::uuid, 3, current_date,
          '19:00', 'Uji jadwal dari RLS')
  returning id into v_id;
  perform set_config('hemosys.sched_a', v_id::text, true);

  insert into public.ttd_logs (user_id, schedule_id, logged_date, status)
  values (current_setting('hemosys.user_a')::uuid,
          current_setting('hemosys.sched_a')::uuid, current_date, 'taken');

  begin
    insert into public.ttd_logs (user_id, schedule_id, logged_date, status)
    values (current_setting('hemosys.user_a')::uuid,
            current_setting('hemosys.sched_a')::uuid, current_date, 'taken');
    raise exception 'FAIL A: log TTD duplikat tanggal diizinkan';
  exception when unique_violation then null;
  end;

  begin
    insert into public.ttd_logs (user_id, schedule_id, logged_date, status)
    values (current_setting('hemosys.user_a')::uuid,
            current_setting('hemosys.sched_b')::uuid, current_date + 1, 'taken');
    raise exception 'FAIL A: log TTD merujuk jadwal pengguna lain diizinkan';
  exception when insufficient_privilege then null;
  end;

  -- edukasi: draft tidak terlihat; menulis konten dilarang
  select count(*) into v_n from public.educational_contents;
  if v_n <> 0 then raise exception 'FAIL A: konten draft terlihat publik (%)', v_n; end if;

  begin
    insert into public.educational_contents (title, slug, content_type)
    values ('Konten liar', 'konten-liar', 'article');
    raise exception 'FAIL A: pengguna biasa bisa menulis konten edukasi';
  exception when insufficient_privilege then null;
  end;

  -- audit log tidak dapat dibaca client sama sekali
  begin
    select count(*) into v_n from public.admin_audit_logs;
    raise exception 'FAIL A: audit log dapat dibaca client';
  exception when insufficient_privilege then null;
  end;

  -- age band: baca milik sendiri; client tidak boleh menulis
  select count(*) into v_n from public.profile_age_bands;
  if v_n <> 1 then raise exception 'FAIL A: age band sendiri tidak terlihat (%)', v_n; end if;

  begin
    insert into public.profile_age_bands (user_id, age_band)
    values (current_setting('hemosys.user_a')::uuid, '18_plus');
    raise exception 'FAIL A: client bisa menulis age band';
  exception when insufficient_privilege then null;
  end;

  begin
    update public.profile_age_bands set age_band = '18_plus'
    where user_id = current_setting('hemosys.user_a')::uuid;
    raise exception 'FAIL A: client bisa mengubah age band';
  exception when insufficient_privilege then null;
  end;

  begin
    delete from public.profile_age_bands
    where user_id = current_setting('hemosys.user_a')::uuid;
    raise exception 'FAIL A: client bisa menghapus age band';
  exception when insufficient_privilege then null;
  end;

  -- permintaan penghapusan: baca milik sendiri; client tidak boleh menulis
  select count(*) into v_n from public.account_deletion_requests;
  if v_n <> 1 then raise exception 'FAIL A: permintaan hapus sendiri tidak terlihat (%)', v_n; end if;

  begin
    insert into public.account_deletion_requests (user_id, reason_code)
    values (current_setting('hemosys.user_a')::uuid, 'other');
    raise exception 'FAIL A: client bisa membuat permintaan hapus langsung';
  exception when insufficient_privilege then null;
  end;

  begin
    update public.account_deletion_requests set status = 'cancelled'
    where user_id = current_setting('hemosys.user_a')::uuid;
    raise exception 'FAIL A: client bisa mengubah permintaan hapus';
  exception when insufficient_privilege then null;
  end;

  begin
    delete from public.account_deletion_requests
    where user_id = current_setting('hemosys.user_a')::uuid;
    raise exception 'FAIL A: client bisa menghapus permintaan hapus';
  exception when insufficient_privilege then null;
  end;

  raise notice 'PASS A: isolasi data, draft-only writes, anti-eskalasi, consent/age_band/deletion server-only';
end $$;

reset role;

-- ============================================================
-- Simulasi backend (service role): tulis hasil & penjelasan
-- ============================================================
insert into public.screening_results (session_id, engine_version)
values (current_setting('hemosys.sess_a')::uuid, '0.1-draft-test');

insert into public.screening_explanations
  (result_id, model_id, prompt_version, explanation, status)
select r.id, 'test-model', 'v1-test', '{"summary": "uji"}'::jsonb, 'fallback'
from public.screening_results r
where r.session_id = current_setting('hemosys.sess_a')::uuid;

-- ============================================================
-- A: hasil hanya milik sendiri; tulis hasil dilarang
-- ============================================================
select set_config(
  'request.jwt.claims',
  json_build_object('sub', current_setting('hemosys.user_a'), 'role', 'authenticated')::text,
  true
);
set local role authenticated;

do $$
declare
  v_n int;
begin
  select count(*) into v_n from public.screening_results;
  if v_n <> 1 then raise exception 'FAIL A2: hasil sendiri tidak terlihat (%)', v_n; end if;

  select count(*) into v_n from public.screening_explanations;
  if v_n <> 1 then raise exception 'FAIL A2: penjelasan sendiri tidak terlihat (%)', v_n; end if;

  begin
    insert into public.screening_results (session_id, engine_version)
    values (current_setting('hemosys.sess_a')::uuid, 'palsu');
    raise exception 'FAIL A2: pengguna bisa menulis hasil';
  exception when insufficient_privilege then null;
  end;

  raise notice 'PASS A2: hasil/penjelasan hanya baca milik sendiri';
end $$;

reset role;

-- ============================================================
-- B: tidak melihat hasil milik A
-- ============================================================
select set_config(
  'request.jwt.claims',
  json_build_object('sub', current_setting('hemosys.user_b'), 'role', 'authenticated')::text,
  true
);
set local role authenticated;

do $$
declare
  v_n int;
begin
  select count(*) into v_n from public.screening_results;
  if v_n <> 0 then raise exception 'FAIL B2: hasil pengguna lain terlihat (%)', v_n; end if;

  select count(*) into v_n from public.screening_explanations;
  if v_n <> 0 then raise exception 'FAIL B2: penjelasan pengguna lain terlihat (%)', v_n; end if;

  select count(*) into v_n from public.profile_age_bands;
  if v_n <> 0 then raise exception 'FAIL B2: age band pengguna lain terlihat (%)', v_n; end if;

  select count(*) into v_n from public.account_deletion_requests;
  if v_n <> 0 then raise exception 'FAIL B2: permintaan hapus pengguna lain terlihat (%)', v_n; end if;

  raise notice 'PASS B2: hasil/age_band/permintaan hapus pengguna lain tidak terlihat';
end $$;

reset role;

-- ============================================================
-- C: admin — TIDAK ada akses client ke data personal/audit
-- ============================================================
select set_config(
  'request.jwt.claims',
  json_build_object('sub', current_setting('hemosys.user_c'), 'role', 'authenticated')::text,
  true
);
set local role authenticated;

do $$
declare
  v_n int;
begin
  select count(*) into v_n from public.screening_sessions;
  if v_n <> 0 then raise exception 'FAIL C: admin client membaca sesi (%)', v_n; end if;

  select count(*) into v_n from public.screening_answers;
  if v_n <> 0 then raise exception 'FAIL C: admin client membaca jawaban (%)', v_n; end if;

  select count(*) into v_n from public.screening_results;
  if v_n <> 0 then raise exception 'FAIL C: admin client membaca hasil (%)', v_n; end if;

  select count(*) into v_n from public.screening_explanations;
  if v_n <> 0 then raise exception 'FAIL C: admin client membaca penjelasan (%)', v_n; end if;

  select count(*) into v_n from public.profiles
  where id = current_setting('hemosys.user_a')::uuid;
  if v_n <> 0 then raise exception 'FAIL C: admin client membaca profil responden'; end if;

  begin
    select count(*) into v_n from public.admin_audit_logs;
    raise exception 'FAIL C: admin client membaca audit log';
  exception when insufficient_privilege then null;
  end;

  select count(*) into v_n from public.profile_age_bands;
  if v_n <> 0 then raise exception 'FAIL C: admin client membaca age band (%)', v_n; end if;

  select count(*) into v_n from public.account_deletion_requests;
  if v_n <> 0 then raise exception 'FAIL C: admin client membaca permintaan hapus (%)', v_n; end if;

  -- kelola konten tetap boleh (policy private.is_admin)
  insert into public.educational_contents
    (title, slug, content_type, body, source_reference, reviewed_by, reviewed_at, status)
  values
    ('Konten uji terbit', 'uji-konten-terbit', 'article', 'Isi uji',
     'Uji otomatis RLS', current_setting('hemosys.user_c')::uuid, now(), 'published');

  begin
    insert into public.user_roles (user_id, role)
    values (current_setting('hemosys.user_c')::uuid, 'super_admin');
    raise exception 'FAIL C: admin bisa menaikkan dirinya jadi super_admin';
  exception when insufficient_privilege then null;
  end;

  raise notice 'PASS C: data personal tidak bisa diakses client admin; konten tetap bisa dikelola';
end $$;

reset role;

-- ============================================================
-- D: super_admin — juga tanpa akses client ke data/audit
-- ============================================================
select set_config(
  'request.jwt.claims',
  json_build_object('sub', current_setting('hemosys.user_d'), 'role', 'authenticated')::text,
  true
);
set local role authenticated;

do $$
declare
  v_n int;
begin
  select count(*) into v_n from public.screening_sessions;
  if v_n <> 0 then raise exception 'FAIL D: super_admin client membaca sesi (%)', v_n; end if;

  begin
    select count(*) into v_n from public.admin_audit_logs;
    raise exception 'FAIL D: super_admin client membaca audit log';
  exception when insufficient_privilege then null;
  end;

  select count(*) into v_n from public.profile_age_bands;
  if v_n <> 0 then raise exception 'FAIL D: super_admin client membaca age band (%)', v_n; end if;

  select count(*) into v_n from public.account_deletion_requests;
  if v_n <> 0 then raise exception 'FAIL D: super_admin client membaca permintaan hapus (%)', v_n; end if;

  raise notice 'PASS D: super_admin tidak punya akses client ke data/audit';
end $$;

reset role;

-- ============================================================
-- anon: hanya konten approved/published dan notis consent aktif
-- ============================================================
select set_config('request.jwt.claims', '', true);
set local role anon;

do $$
declare
  v_n int;
begin
  select count(*) into v_n from public.educational_contents;
  if v_n <> 1 then raise exception 'FAIL anon: konten terlihat % (harusnya hanya 1 published)', v_n; end if;

  -- Satu notis uji + satu notis draft dari migrasi 0011.
  select count(*) into v_n from public.consent_notices;
  if v_n <> 2 then raise exception 'FAIL anon: notis consent aktif tidak terbaca (%)', v_n; end if;

  begin
    select count(*) into v_n from public.screening_sessions;
    raise exception 'FAIL anon: sesi skrining terbaca publik';
  exception when insufficient_privilege then null;
  end;

  begin
    insert into public.educational_contents (title, slug, content_type)
    values ('Konten anon', 'konten-anon', 'article');
    raise exception 'FAIL anon: anon bisa menulis konten';
  exception when insufficient_privilege then null;
  end;

  begin
    select count(*) into v_n from public.profile_age_bands;
    raise exception 'FAIL anon: age band terbaca publik';
  exception when insufficient_privilege then null;
  end;

  begin
    select count(*) into v_n from public.account_deletion_requests;
    raise exception 'FAIL anon: permintaan hapus terbaca publik';
  exception when insufficient_privilege then null;
  end;

  raise notice 'PASS anon: hanya konten terbit & notis aktif yang terlihat';
end $$;

reset role;

-- ============================================================
-- public.submit_screening (wrapper) + private.submit_screening: atomik,
-- idempoten, isolasi pengguna
-- ============================================================
do $$
declare
  v_id uuid;
  v_dup uuid;
  v_b_id uuid;
  v_answers jsonb;
  v_n int;
begin
  v_answers := jsonb_build_array(
    jsonb_build_object('question_number', 1, 'sub_field', '', 'answer_code', null,
                       'answer_text', null, 'numeric_value', 14, 'unit', 'tahun'),
    jsonb_build_object('question_number', 2, 'sub_field', '', 'answer_code', 'ya',
                       'answer_text', 'Ya', 'numeric_value', null, 'unit', null),
    jsonb_build_object('question_number', 3, 'sub_field', '', 'answer_code', 'first_menstruation_age',
                       'answer_text', null, 'numeric_value', 12, 'unit', 'tahun'),
    jsonb_build_object('question_number', 4, 'sub_field', '', 'answer_code', 'tidak_pernah',
                       'answer_text', 'Tidak pernah', 'numeric_value', null, 'unit', null)
  );

  v_id := public.submit_screening(
    current_setting('hemosys.user_a')::uuid, '1.0', '0.0-pending',
    '00000000-0000-4000-8000-000000000101', v_answers
  );
  if v_id is null then raise exception 'FAIL submit: id tidak dikembalikan'; end if;

  select count(*) into v_n from public.screening_answers
  where session_id = v_id;
  if v_n <> 4 then raise exception 'FAIL submit: jumlah jawaban % (harus 4)', v_n; end if;

  select count(*) into v_n from public.screening_sessions
  where id = v_id and status = 'submitted' and submitted_at is not null;
  if v_n <> 1 then raise exception 'FAIL submit: sesi bukan submitted'; end if;

  v_dup := public.submit_screening(
    current_setting('hemosys.user_a')::uuid, '1.0', '0.0-pending',
    '00000000-0000-4000-8000-000000000101', v_answers
  );
  if v_dup <> v_id then raise exception 'FAIL submit: idempotensi gagal'; end if;

  select count(*) into v_n from public.screening_answers
  where session_id = v_id;
  if v_n <> 4 then raise exception 'FAIL submit: jawaban terduplikasi pada pengiriman ulang'; end if;

  v_b_id := public.submit_screening(
    current_setting('hemosys.user_b')::uuid, '1.0', '0.0-pending',
    '00000000-0000-4000-8000-000000000102', v_answers
  );
  if v_b_id = v_id then raise exception 'FAIL submit: sesi pengguna lain memakai id yang sama'; end if;

  begin
    v_id := public.submit_screening(
      current_setting('hemosys.user_a')::uuid, '1.0', '0.0-pending', null, v_answers
    );
    raise exception 'FAIL submit: client_request_id null diterima';
  exception when check_violation then null;
  end;

  raise notice 'PASS submit: atomik, idempoten, terisolasi per pengguna';
end $$;

-- ============================================================
-- RPC wrapper: signature, grant, dan implementasi private
-- ============================================================
-- PostgREST hanya mengekspos schema public. Pemeriksaan lokal di bawah
-- membuktikan klien tidak punya EXECUTE/USAGE; verifikasi exposed schema
-- dilakukan di staging (Stage 5.1B).
do $$
begin
  if to_regprocedure('public.submit_screening(uuid,text,text,uuid,jsonb)') is null then
    raise exception 'FAIL rpc: wrapper publik tidak ada';
  end if;
  if to_regprocedure('private.submit_screening(uuid,text,text,uuid,jsonb)') is null then
    raise exception 'FAIL rpc: implementasi private hilang';
  end if;

  if not has_function_privilege(
    'service_role', 'public.submit_screening(uuid,text,text,uuid,jsonb)', 'execute'
  ) then
    raise exception 'FAIL rpc: service_role tidak punya EXECUTE wrapper';
  end if;
  if has_function_privilege(
    'anon', 'public.submit_screening(uuid,text,text,uuid,jsonb)', 'execute'
  ) then
    raise exception 'FAIL rpc: anon punya EXECUTE wrapper';
  end if;
  if has_function_privilege(
    'authenticated', 'public.submit_screening(uuid,text,text,uuid,jsonb)', 'execute'
  ) then
    raise exception 'FAIL rpc: authenticated punya EXECUTE wrapper';
  end if;

  if has_function_privilege(
    'anon', 'private.submit_screening(uuid,text,text,uuid,jsonb)', 'execute'
  ) then
    raise exception 'FAIL rpc: anon punya EXECUTE private';
  end if;
  if has_function_privilege(
    'authenticated', 'private.submit_screening(uuid,text,text,uuid,jsonb)', 'execute'
  ) then
    raise exception 'FAIL rpc: authenticated punya EXECUTE private';
  end if;
  if has_schema_privilege('anon', 'private', 'usage') then
    raise exception 'FAIL rpc: anon punya USAGE schema private';
  end if;

  raise notice 'PASS rpc: wrapper publik terbatas; private tidak dapat dieksekusi klien';
end $$;

-- service_role benar-benar dapat mengeksekusi wrapper.
set local role service_role;

do $$
declare
  v_id uuid;
begin
  v_id := public.submit_screening(
    current_setting('hemosys.user_a')::uuid, '1.0', '0.0-pending',
    '00000000-0000-4000-8000-000000000105',
    jsonb_build_array(
      jsonb_build_object('question_number', 1, 'sub_field', '',
                         'numeric_value', 14, 'unit', 'tahun')
    )
  );
  if v_id is null then
    raise exception 'FAIL rpc: service_role gagal mengeksekusi wrapper';
  end if;
end $$;

reset role;

do $$
begin
  if not exists (
    select 1 from public.screening_sessions
    where client_request_id = '00000000-0000-4000-8000-000000000105'
  ) then
    raise exception 'FAIL rpc: sesi dari wrapper service_role tidak tersimpan';
  end if;
  raise notice 'PASS rpc: service_role dapat mengeksekusi wrapper';
end $$;

-- anon tidak boleh mengeksekusi wrapper.
set local role anon;

do $$
begin
  begin
    perform public.submit_screening(
      current_setting('hemosys.user_a')::uuid, '1.0', '0.0-pending',
      '00000000-0000-4000-8000-000000000106', '[]'::jsonb
    );
    raise exception 'FAIL rpc: anon bisa mengeksekusi wrapper';
  exception when insufficient_privilege then null;
  end;
  raise notice 'PASS rpc: anon ditolak';
end $$;

reset role;

-- Klien (authenticated) tidak boleh memanggil wrapper maupun private.
select set_config(
  'request.jwt.claims',
  json_build_object('sub', current_setting('hemosys.user_a'), 'role', 'authenticated')::text,
  true
);
set local role authenticated;

do $$
declare
  v_id uuid;
begin
  begin
    v_id := public.submit_screening(
      current_setting('hemosys.user_a')::uuid, '1.0', '0.0-pending',
      '00000000-0000-4000-8000-000000000103', '[]'::jsonb
    );
    raise exception 'FAIL submit: authenticated bisa memanggil wrapper';
  exception when insufficient_privilege then null;
  end;

  begin
    v_id := private.submit_screening(
      current_setting('hemosys.user_a')::uuid, '1.0', '0.0-pending',
      '00000000-0000-4000-8000-000000000107', '[]'::jsonb
    );
    raise exception 'FAIL submit: authenticated bisa memanggil private';
  exception when insufficient_privilege then null;
  end;

  raise notice 'PASS submit: wrapper dan private tidak diekspos ke klien';
end $$;

reset role;

-- ============================================================
-- Stage 6.4.4: kontrak hasil + RPC submit_screening_with_result
-- ============================================================
do $$
declare
  v_n int;
begin
  select count(*) into v_n
  from information_schema.columns
  where table_schema = 'public'
    and table_name = 'screening_results'
    and column_name in ('result', 'contract_version', 'ruleset_version')
    and is_nullable = 'YES';
  if v_n <> 3 then
    raise exception 'FAIL 6.4.4: kolom hasil baru tidak nullable (%)', v_n;
  end if;

  select count(*) into v_n
  from pg_constraint
  where conname in (
    'screening_results_result_object_shape',
    'screening_results_contract_version_length',
    'screening_results_contract_version_format',
    'screening_results_ruleset_version_length',
    'screening_results_version_triple'
  );
  if v_n <> 5 then
    raise exception 'FAIL 6.4.4: constraint hasil baru tidak lengkap (%)', v_n;
  end if;

  select count(*) into v_n
  from pg_constraint c
  join pg_class t on t.oid = c.conrelid
  where t.relname = 'screening_results' and c.contype = 'u';
  if v_n < 1 then
    raise exception 'FAIL 6.4.4: unique screening_results.session_id hilang';
  end if;

  select count(*) into v_n
  from public.screening_results
  where result is null and contract_version is null and ruleset_version is null;
  if v_n < 1 then
    raise exception 'FAIL 6.4.4: baris lama tidak kompatibel';
  end if;

  raise notice 'PASS 0009: kolom nullable, constraint, unique, dan baris lama';
end $$;

set local role service_role;

do $$
declare
  v_answers jsonb;
  v_answers_bad jsonb;
  v_result jsonb;
  v_other jsonb;
  v_id uuid;
  v_dup uuid;
  v_legacy uuid;
  v_n int;
  v_stored jsonb;
  v_engine text;
  v_ruleset text;
  v_contract text;
begin
  v_answers := jsonb_build_object('rows', jsonb_build_array(
    jsonb_build_object('question_number', 1, 'sub_field', '',
                       'answer_code', null, 'answer_text', null,
                       'numeric_value', 14, 'unit', 'tahun'),
    jsonb_build_object('question_number', 2, 'sub_field', '',
                       'answer_code', 'ya', 'answer_text', 'Ya',
                       'numeric_value', null, 'unit', null)
  ));

  v_result := jsonb_build_object(
    'scope_status', 'in_scope',
    'data_status', 'ready',
    'screening_summary', 'no_specific_findings',
    'hb_assessment', 'not_available',
    'pregnancy_status', 'not_assessed',
    'findings', '[]'::jsonb,
    'consistency_warnings', '[]'::jsonb,
    'follow_up', 'general_education'
  );

  v_other := jsonb_build_object(
    'scope_status', 'in_scope',
    'data_status', 'ready',
    'screening_summary', 'findings_reported',
    'hb_assessment', 'not_available',
    'pregnancy_status', 'not_assessed',
    'findings', jsonb_build_array('reported_frequent_fatigue'),
    'consistency_warnings', '[]'::jsonb,
    'follow_up', 'discuss_with_health_worker'
  );

  -- 1. Submit baru: satu sesi, dua jawaban, satu hasil.
  v_id := public.submit_screening_with_result(
    current_setting('hemosys.user_a')::uuid,
    '1.1', 'hemosys-ruleset/1.0.0',
    '00000000-0000-4000-8000-000000000201',
    v_answers, 'hemosys-engine/1.0.0', 'hemosys-result/1.0', v_result
  );
  if v_id is null then raise exception 'FAIL 6.4.4: submit valid gagal'; end if;

  -- Kembali ke role sesi (postgres) agar pemeriksaan tidak terhalang RLS.
  perform set_config('role', session_user::text, true);

  select count(*) into v_n from public.screening_answers where session_id = v_id;
  if v_n <> 2 then raise exception 'FAIL 6.4.4: jumlah jawaban % (harus 2)', v_n; end if;

  select count(*) into v_n from public.screening_results where session_id = v_id;
  if v_n <> 1 then raise exception 'FAIL 6.4.4: jumlah hasil % (harus 1)', v_n; end if;

  -- 2. Duplicate: id, jawaban, hasil, dan versi tidak berubah.
  v_dup := public.submit_screening_with_result(
    current_setting('hemosys.user_a')::uuid,
    '1.1', 'hemosys-ruleset/9.9.9',
    '00000000-0000-4000-8000-000000000201',
    v_answers, 'hemosys-engine/9.9.9', 'hemosys-result/1.0', v_other
  );
  if v_dup <> v_id then raise exception 'FAIL 6.4.4: duplicate id berbeda'; end if;

  select count(*) into v_n from public.screening_answers where session_id = v_id;
  if v_n <> 2 then raise exception 'FAIL 6.4.4: jawaban terduplikasi'; end if;

  select count(*) into v_n from public.screening_results where session_id = v_id;
  if v_n <> 1 then raise exception 'FAIL 6.4.4: hasil terduplikasi'; end if;

  select result, engine_version, ruleset_version, contract_version
    into v_stored, v_engine, v_ruleset, v_contract
  from public.screening_results where session_id = v_id;
  if v_stored <> v_result then raise exception 'FAIL 6.4.4: hasil tertimpa'; end if;
  if v_engine <> 'hemosys-engine/1.0.0'
     or v_ruleset <> 'hemosys-ruleset/1.0.0'
     or v_contract <> 'hemosys-result/1.0' then
    raise exception 'FAIL 6.4.4: versi tertimpa';
  end if;

  -- 3. Retry sesi lama tanpa hasil: tidak backfill.
  v_legacy := public.submit_screening(
    current_setting('hemosys.user_a')::uuid,
    '1.1', '0.0-pending',
    '00000000-0000-4000-8000-000000000202',
    jsonb_build_array(
      jsonb_build_object('question_number', 1, 'sub_field', '',
                         'numeric_value', 14, 'unit', 'tahun')
    )
  );
  v_dup := public.submit_screening_with_result(
    current_setting('hemosys.user_a')::uuid,
    '1.1', 'hemosys-ruleset/1.0.0',
    '00000000-0000-4000-8000-000000000202',
    v_answers, 'hemosys-engine/1.0.0', 'hemosys-result/1.0', v_result
  );
  if v_dup <> v_legacy then raise exception 'FAIL 6.4.4: retry sesi lama id berbeda'; end if;
  select count(*) into v_n from public.screening_results where session_id = v_legacy;
  if v_n <> 0 then raise exception 'FAIL 6.4.4: sesi lama di-backfill'; end if;
  select count(*) into v_n from public.screening_answers where session_id = v_legacy;
  if v_n <> 1 then raise exception 'FAIL 6.4.4: jawaban sesi lama berubah'; end if;

  -- 4. Rollback: kegagalan insert jawaban membatalkan sesi + hasil.
  v_answers_bad := jsonb_build_object('rows', jsonb_build_array(
    jsonb_build_object('question_number', 1, 'sub_field', '',
                       'numeric_value', 20000, 'unit', 'tahun')
  ));
  begin
    perform public.submit_screening_with_result(
      current_setting('hemosys.user_a')::uuid,
      '1.1', 'hemosys-ruleset/1.0.0',
      '00000000-0000-4000-8000-000000000203',
      v_answers_bad, 'hemosys-engine/1.0.0', 'hemosys-result/1.0', v_result
    );
    raise exception 'FAIL 6.4.4: RPC menerima jawaban invalid';
  exception when check_violation then null;
  end;
  select count(*) into v_n from public.screening_sessions
    where client_request_id = '00000000-0000-4000-8000-000000000203';
  if v_n <> 0 then raise exception 'FAIL 6.4.4: sesi parsial tersimpan'; end if;
  select count(*) into v_n
  from public.screening_answers a
  join public.screening_sessions s on s.id = a.session_id
  where s.client_request_id = '00000000-0000-4000-8000-000000000203';
  if v_n <> 0 then raise exception 'FAIL 6.4.4: jawaban parsial tersimpan'; end if;

  -- 4b. Rollback: kegagalan insert result membatalkan sesi + jawaban.
  begin
    perform public.submit_screening_with_result(
      current_setting('hemosys.user_a')::uuid,
      '1.1', 'hemosys-ruleset/1.0.0',
      '00000000-0000-4000-8000-000000000215',
      v_answers, repeat('e', 41), 'hemosys-result/1.0', v_result
    );
    raise exception 'FAIL 6.4.4: RPC menerima engine_version terlalu panjang';
  exception when check_violation then null;
  end;
  select count(*) into v_n from public.screening_sessions
    where client_request_id = '00000000-0000-4000-8000-000000000215';
  if v_n <> 0 then
    raise exception 'FAIL 6.4.4: sesi parsial tersimpan (result gagal)';
  end if;
  select count(*) into v_n
  from public.screening_answers a
  join public.screening_sessions s on s.id = a.session_id
  where s.client_request_id = '00000000-0000-4000-8000-000000000215';
  if v_n <> 0 then
    raise exception 'FAIL 6.4.4: jawaban parsial tersimpan (result gagal)';
  end if;

  -- 5. Validasi bentuk/isi hasil.
  begin
    perform public.submit_screening_with_result(
      current_setting('hemosys.user_a')::uuid,
      '1.1', 'hemosys-ruleset/1.0.0',
      '00000000-0000-4000-8000-000000000204',
      v_answers, 'hemosys-engine/1.0.0', 'hemosys-result/1.0',
      jsonb_build_array()
    );
    raise exception 'FAIL 6.4.4: p_result array diterima';
  exception when check_violation then null;
  end;

  begin
    perform public.submit_screening_with_result(
      current_setting('hemosys.user_a')::uuid,
      '1.1', 'hemosys-ruleset/1.0.0',
      '00000000-0000-4000-8000-000000000205',
      v_answers, 'hemosys-engine/1.0.0', 'hemosys-result/1.0',
      v_result - 'follow_up'
    );
    raise exception 'FAIL 6.4.4: field wajib hilang diterima';
  exception when check_violation then null;
  end;

  begin
    perform public.submit_screening_with_result(
      current_setting('hemosys.user_a')::uuid,
      '1.1', 'hemosys-ruleset/1.0.0',
      '00000000-0000-4000-8000-000000000206',
      v_answers, 'hemosys-engine/1.0.0', 'hemosys-result/1.0',
      v_result || jsonb_build_object('data_status', 'not_assessed')
    );
    raise exception 'FAIL 6.4.4: enum data_status tidak valid diterima';
  exception when check_violation then null;
  end;

  begin
    perform public.submit_screening_with_result(
      current_setting('hemosys.user_a')::uuid,
      '1.1', 'hemosys-ruleset/1.0.0',
      '00000000-0000-4000-8000-000000000207',
      v_answers, 'hemosys-engine/1.0.0', 'hemosys-result/1.0',
      jsonb_build_object(
        'scope_status', 'out_of_scope',
        'data_status', 'ready',
        'screening_summary', 'not_applicable',
        'hb_assessment', 'not_assessed',
        'pregnancy_status', 'not_assessed',
        'findings', '[]'::jsonb,
        'consistency_warnings', '[]'::jsonb,
        'follow_up', 'not_applicable'
      )
    );
    raise exception 'FAIL 6.4.4: kombinasi out_of_scope tidak valid diterima';
  exception when check_violation then null;
  end;

  begin
    perform public.submit_screening_with_result(
      current_setting('hemosys.user_a')::uuid,
      '1.1', 'hemosys-ruleset/1.0.0',
      '00000000-0000-4000-8000-000000000208',
      v_answers, 'hemosys-engine/1.0.0', 'hemosys-result/2.0', v_result
    );
    raise exception 'FAIL 6.4.4: contract_version tidak didukung diterima';
  exception when check_violation then null;
  end;

  begin
    perform public.submit_screening_with_result(
      current_setting('hemosys.user_a')::uuid,
      '1.1', 'hemosys-ruleset/1.0.0',
      '00000000-0000-4000-8000-000000000209',
      v_answers, 'hemosys-engine/1.0.0', 'hemosys-result/1.0',
      v_result || jsonb_build_object('findings', jsonb_build_array('not_a_finding'))
    );
    raise exception 'FAIL 6.4.4: kode finding tidak dikenal diterima';
  exception when check_violation then null;
  end;

  begin
    perform public.submit_screening_with_result(
      current_setting('hemosys.user_a')::uuid,
      '1.1', 'hemosys-ruleset/1.0.0',
      '00000000-0000-4000-8000-000000000210',
      '[]'::jsonb, 'hemosys-engine/1.0.0', 'hemosys-result/1.0', v_result
    );
    raise exception 'FAIL 6.4.4: p_answers array diterima';
  exception when check_violation then null;
  end;

  begin
    perform public.submit_screening_with_result(
      current_setting('hemosys.user_a')::uuid,
      '1.1', 'hemosys-ruleset/1.0.0',
      '00000000-0000-4000-8000-000000000211',
      '{}'::jsonb, 'hemosys-engine/1.0.0', 'hemosys-result/1.0', v_result
    );
    raise exception 'FAIL 6.4.4: p_answers tanpa rows diterima';
  exception when check_violation then null;
  end;

  begin
    perform public.submit_screening_with_result(
      null,
      '1.1', 'hemosys-ruleset/1.0.0',
      '00000000-0000-4000-8000-000000000212',
      v_answers, 'hemosys-engine/1.0.0', 'hemosys-result/1.0', v_result
    );
    raise exception 'FAIL 6.4.4: p_user_id null diterima';
  exception when check_violation then null;
  end;

  raise notice 'PASS 0009: RPC atomik, idempoten, rollback, dan validasi hasil';
end $$;

reset role;

-- anon dan authenticated tidak boleh mengeksekusi RPC baru.
set local role anon;

do $$
begin
  begin
    perform public.submit_screening_with_result(
      current_setting('hemosys.user_a')::uuid,
      '1.1', 'hemosys-ruleset/1.0.0',
      '00000000-0000-4000-8000-000000000213',
      '{}'::jsonb, 'hemosys-engine/1.0.0', 'hemosys-result/1.0', '{}'::jsonb
    );
    raise exception 'FAIL 6.4.4: anon bisa mengeksekusi RPC';
  exception when insufficient_privilege then null;
  end;
  raise notice 'PASS 0009: anon ditolak';
end $$;

reset role;

select set_config(
  'request.jwt.claims',
  json_build_object('sub', current_setting('hemosys.user_a'), 'role', 'authenticated')::text,
  true
);
set local role authenticated;

do $$
begin
  begin
    perform public.submit_screening_with_result(
      current_setting('hemosys.user_a')::uuid,
      '1.1', 'hemosys-ruleset/1.0.0',
      '00000000-0000-4000-8000-000000000214',
      '{}'::jsonb, 'hemosys-engine/1.0.0', 'hemosys-result/1.0', '{}'::jsonb
    );
    raise exception 'FAIL 6.4.4: authenticated bisa mengeksekusi RPC';
  exception when insufficient_privilege then null;
  end;
  raise notice 'PASS 0009: authenticated ditolak';
end $$;

reset role;

-- service_role tidak boleh INSERT/UPDATE langsung ke screening_results.
set local role service_role;

do $$
declare
  v_n int;
begin
  begin
    insert into public.screening_results (session_id, engine_version)
    values (current_setting('hemosys.sess_b')::uuid, 'palsu');
    raise exception 'FAIL 6.4.4: service_role bisa INSERT screening_results';
  exception when insufficient_privilege then null;
  end;

  begin
    update public.screening_results set engine_version = engine_version
    where session_id = current_setting('hemosys.sess_a')::uuid;
    raise exception 'FAIL 6.4.4: service_role bisa UPDATE screening_results';
  exception when insufficient_privilege then null;
  end;

  raise notice 'PASS 0009: service_role tanpa INSERT/UPDATE langsung';
end $$;

reset role;

-- 0014: RPC submit_screening_v2 (V2) — valid, idempoten, duplikat ditolak.
set local role service_role;

do $$
declare
  v_user uuid := current_setting('hemosys.user_a')::uuid;
  v_answers jsonb;
  v_result jsonb;
  v_id uuid;
  v_id2 uuid;
begin
  select jsonb_build_object(
    'rows',
    jsonb_agg(
      jsonb_build_object(
        'question_id', 'q' || lpad(g::text, 2, '0') || '_item',
        'question_number', g,
        'answer_text', 'Tidak ingin menjawab'
      )
      order by g
    )
  )
  into v_answers
  from generate_series(1, 30) g;

  v_result := jsonb_build_object(
    'contract_version', 'sirani-screening/2.0',
    'scope', 'in_scope',
    'factors_to_consider', '[]'::jsonb,
    'education', '[]'::jsonb,
    'follow_up', '[]'::jsonb,
    'evidence', '[]'::jsonb,
    'notes', '["Hasil ini bukan diagnosis."]'::jsonb
  );

  v_id := public.submit_screening_v2(
    v_user, '2.0', 'siraniv2-rules/1.0',
    '00000000-0000-4000-8000-000000000301',
    v_answers, 'sirani-v2-engine/1.0', 'sirani-screening/2.0', v_result
  );
  if v_id is null then
    raise exception 'FAIL 0014: submit_screening_v2 mengembalikan null';
  end if;

  v_id2 := public.submit_screening_v2(
    v_user, '2.0', 'siraniv2-rules/1.0',
    '00000000-0000-4000-8000-000000000301',
    v_answers, 'sirani-v2-engine/1.0', 'sirani-screening/2.0', v_result
  );
  if v_id2 <> v_id then
    raise exception 'FAIL 0014: submit_screening_v2 tidak idempoten';
  end if;

  begin
    perform public.submit_screening_v2(
      v_user, '2.0', 'siraniv2-rules/1.0',
      '00000000-0000-4000-8000-000000000302',
      jsonb_set(
        v_answers,
        '{rows,1,question_id}',
        v_answers -> 'rows' -> 0 -> 'question_id'
      ),
      'sirani-v2-engine/1.0', 'sirani-screening/2.0', v_result
    );
    raise exception 'FAIL 0014: question_id duplikat diterima';
  exception when check_violation then null;
  end;

  begin
    perform public.submit_screening_v2(
      v_user, '2.0', 'siraniv2-rules/1.0',
      '00000000-0000-4000-8000-000000000303',
      jsonb_set(v_answers, '{rows,0,question_number}', '99'::jsonb),
      'sirani-v2-engine/1.0', 'sirani-screening/2.0', v_result
    );
    raise exception 'FAIL 0014: question_number 99 diterima';
  exception when check_violation then null;
  end;

  raise notice 'PASS 0014: submit_screening_v2 valid, idempoten, dan memvalidasi jawaban';
end $$;

reset role;

do $$ begin raise notice 'SEMUA PEMERIKSAAN RLS LULUS'; end $$;

rollback;
