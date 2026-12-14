-- HEMOSYS — 0001: skema awal
-- Prasyarat: proyek Supabase (schema auth & tabel auth.users tersedia).
-- Urutan: 0001 -> 0002 -> 0003. Jangan dijalankan ulang tanpa reset database.
-- Lihat docs/DATABASE_SETUP.md.

begin;

-- ============================================================
-- profiles: 1-1 dengan auth.users
-- ============================================================
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text,
  age_years smallint,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint profiles_display_name_length
    check (display_name is null or char_length(display_name) between 1 and 80),
  -- Batas kewajaran data, bukan ambang klinis.
  constraint profiles_age_sanity
    check (age_years is null or age_years between 5 and 100)
);

comment on table public.profiles is
  'Profil minimum. Jangan menambah alamat/nomor identitas tanpa tinjauan privasi.';

-- ============================================================
-- user_roles: hanya role elevated yang disimpan.
-- Tidak ada baris = pengguna biasa ("user" bersifat implisit).
-- ============================================================
create table public.user_roles (
  user_id uuid not null references auth.users (id) on delete cascade,
  role text not null,
  created_at timestamptz not null default now(),
  primary key (user_id, role),
  constraint user_roles_role_check
    check (role in ('user', 'admin', 'super_admin'))
);

comment on table public.user_roles is
  'Role elevated. Hanya server (service role) yang boleh menulis; pengguna tidak dapat mengubah role sendiri.';

-- ============================================================
-- consent_records: catatan keputusan consent (append-only)
-- ============================================================
create table public.consent_records (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  notice_version text not null,
  status text not null,
  mechanism text not null,
  decided_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  constraint consent_records_notice_version_length
    check (char_length(notice_version) between 1 and 40),
  constraint consent_records_status_check
    check (status in ('granted', 'withdrawn')),
  constraint consent_records_mechanism_check
    check (mechanism in ('self', 'guardian'))
);

create index consent_records_user_decided_idx
  on public.consent_records (user_id, decided_at desc);

-- ============================================================
-- screening_sessions
-- ============================================================
create table public.screening_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  questionnaire_code text not null default 'SIRANI',
  questionnaire_version text not null default '1.0',
  ruleset_version text not null,
  status text not null default 'draft',
  submitted_at timestamptz,
  created_at timestamptz not null default now(),
  constraint screening_sessions_questionnaire_code_check
    check (questionnaire_code = 'SIRANI'),
  constraint screening_sessions_version_lengths
    check (char_length(questionnaire_version) between 1 and 20
       and char_length(ruleset_version) between 1 and 40),
  constraint screening_sessions_status_check
    check (status in ('draft', 'submitted', 'processed')),
  -- draft harus tanpa submitted_at; submitted/processed wajib punya submitted_at.
  constraint screening_sessions_submitted_at_consistency
    check ((status = 'draft') = (submitted_at is null))
);

create index screening_sessions_user_submitted_idx
  on public.screening_sessions (user_id, submitted_at desc);

-- ============================================================
-- screening_answers
-- sub_field membedakan jawaban multi-nilai:
--   Q19: hb_value_g_dl (numeric) / hb_test_date (answer_text ISO-8601)
--   Q20: weight_kg, height_cm, muac_cm (numeric)
-- Kosong ('') untuk pertanyaan biasa.
-- ============================================================
create table public.screening_answers (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.screening_sessions (id) on delete cascade,
  question_number smallint not null,
  sub_field text not null default '',
  answer_code text,
  answer_text text,
  numeric_value numeric,
  unit text,
  raw_payload jsonb,
  constraint screening_answers_question_number_check
    check (question_number between 1 and 20),
  constraint screening_answers_sub_field_check
    check (sub_field ~ '^[a-z0-9_]{0,40}$'),
  constraint screening_answers_answer_code_length
    check (answer_code is null or char_length(answer_code) between 1 and 40),
  constraint screening_answers_answer_text_length
    check (answer_text is null or char_length(answer_text) <= 500),
  -- Batas kewajaran data (bukan ambang klinis); menolak NaN/Infinity.
  constraint screening_answers_numeric_sanity
    check (numeric_value is null or numeric_value between 0 and 10000),
  constraint screening_answers_unit_check
    check (unit is null or unit in ('g/dL', 'kg', 'cm', 'tahun')),
  constraint screening_answers_raw_payload_object
    check (raw_payload is null or jsonb_typeof(raw_payload) = 'object'),
  -- Jangan simpan baris kosong yang bisa disalahartikan sebagai jawaban.
  constraint screening_answers_not_empty
    check (answer_code is not null or answer_text is not null
       or numeric_value is not null or raw_payload is not null),
  constraint screening_answers_unique_per_question
    unique (session_id, question_number, sub_field)
);

-- ============================================================
-- screening_results: ditulis server (service role) setelah rule engine
-- ============================================================
create table public.screening_results (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null unique
    references public.screening_sessions (id) on delete cascade,
  engine_version text not null,
  findings jsonb not null default '[]'::jsonb,
  hb_assessment jsonb not null default '{"status": "not_assessed"}'::jsonb,
  follow_up jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  constraint screening_results_engine_version_length
    check (char_length(engine_version) between 1 and 40),
  constraint screening_results_findings_array
    check (jsonb_typeof(findings) = 'array'),
  constraint screening_results_hb_assessment_object
    check (jsonb_typeof(hb_assessment) = 'object'),
  constraint screening_results_follow_up_array
    check (jsonb_typeof(follow_up) = 'array')
);

comment on table public.screening_results is
  'Hasil rule engine. Tidak boleh memuat label diagnosis atau skor tak tervalidasi.';

-- ============================================================
-- screening_explanations: penjelasan AI tervalidasi
-- ============================================================
create table public.screening_explanations (
  id uuid primary key default gen_random_uuid(),
  result_id uuid not null
    references public.screening_results (id) on delete cascade,
  provider text not null default 'TokenHarbor',
  model_id text not null,
  prompt_version text not null,
  explanation jsonb not null,
  status text not null,
  created_at timestamptz not null default now(),
  constraint screening_explanations_status_check
    check (status in ('success', 'fallback', 'failed')),
  constraint screening_explanations_explanation_object
    check (jsonb_typeof(explanation) = 'object'),
  constraint screening_explanations_text_lengths
    check (char_length(provider) between 1 and 40
       and char_length(model_id) between 1 and 80
       and char_length(prompt_version) between 1 and 40)
);

create index screening_explanations_result_created_idx
  on public.screening_explanations (result_id, created_at desc);

-- ============================================================
-- ttd_schedules & ttd_logs
-- ============================================================
create table public.ttd_schedules (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  preferred_day smallint not null,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint ttd_schedules_preferred_day_check
    check (preferred_day between 0 and 6)
);

create index ttd_schedules_user_idx on public.ttd_schedules (user_id);

create table public.ttd_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  schedule_id uuid references public.ttd_schedules (id) on delete set null,
  logged_date date not null,
  status text not null,
  note text,
  created_at timestamptz not null default now(),
  constraint ttd_logs_status_check check (status in ('taken', 'skipped')),
  constraint ttd_logs_note_length
    check (note is null or char_length(note) <= 280),
  constraint ttd_logs_unique_daily unique (user_id, logged_date)
);

create index ttd_logs_schedule_idx on public.ttd_logs (schedule_id);

comment on table public.ttd_logs is
  'Pencatatan checklist TTD, bukan resep/instruksi medis.';

-- ============================================================
-- educational_contents
-- ============================================================
create table public.educational_contents (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  slug text not null unique,
  content_type text not null,
  body text,
  asset_url text,
  source_reference text,
  reviewed_by uuid references auth.users (id) on delete set null,
  reviewed_at timestamptz,
  status text not null default 'draft',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint educational_contents_title_length
    check (char_length(title) between 1 and 200),
  constraint educational_contents_slug_format
    check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  constraint educational_contents_content_type_check
    check (content_type in ('article', 'poster', 'infographic', 'video')),
  constraint educational_contents_status_check
    check (status in ('draft', 'approved', 'published', 'archived')),
  -- konten kesehatan wajib punya sumber + reviewer sebelum tampil publik
  constraint educational_contents_review_required check (
    status not in ('approved', 'published')
    or (source_reference is not null
        and reviewed_by is not null
        and reviewed_at is not null)
  )
);

create index educational_contents_status_updated_idx
  on public.educational_contents (status, updated_at desc);

-- ============================================================
-- admin_audit_logs: append-only, ditulis server
-- ============================================================
create table public.admin_audit_logs (
  id uuid primary key default gen_random_uuid(),
  admin_user_id uuid references auth.users (id) on delete set null,
  action text not null,
  resource_type text not null,
  resource_id text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  constraint admin_audit_logs_action_length
    check (char_length(action) between 1 and 80),
  constraint admin_audit_logs_resource_type_length
    check (char_length(resource_type) between 1 and 60),
  constraint admin_audit_logs_metadata_object
    check (jsonb_typeof(metadata) = 'object')
);

create index admin_audit_logs_created_idx
  on public.admin_audit_logs (created_at desc);
create index admin_audit_logs_admin_created_idx
  on public.admin_audit_logs (admin_user_id, created_at desc);

-- ============================================================
-- Triggers
-- ============================================================
create function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

create trigger ttd_schedules_set_updated_at
  before update on public.ttd_schedules
  for each row execute function public.set_updated_at();

create trigger educational_contents_set_updated_at
  before update on public.educational_contents
  for each row execute function public.set_updated_at();

-- Buat profil otomatis saat akun auth dibuat.
create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, nullif(new.raw_user_meta_data ->> 'display_name', ''))
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

commit;
