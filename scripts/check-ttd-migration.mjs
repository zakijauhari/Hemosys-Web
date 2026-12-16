// Verifikasi khusus integritas migration 0010 (checklist TTD) di PGlite.
// Menerapkan migrasi 0001–0009, menanam data jadwal dengan created_at terkontrol,
// menerapkan 0010, lalu memeriksa backfill WIB, FK pemilik jadwal, unique harian,
// dan least-privilege grant. Bukan pengganti verifikasi PostgreSQL/Supabase nyata.

import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { PGlite } from '@electric-sql/pglite'

const root = fileURLToPath(new URL('..', import.meta.url))
const db = new PGlite()

let failures = 0

async function step(label, fn) {
  try {
    await fn()
    console.log(`OK   ${label}`)
  } catch (error) {
    failures += 1
    console.error(`FAIL ${label}`)
    console.error(`     ${error.message}`)
  }
}

function assert(condition, message) {
  if (!condition) throw new Error(message)
}

// Harapan: statement gagal dengan kode Postgres tertentu.
async function stepRejects(label, sql, params, code) {
  await step(label, async () => {
    try {
      await db.query(sql, params)
    } catch (error) {
      assert(
        error.code === code,
        `kode error ${error.code ?? '-'} (harap ${code}): ${error.message}`,
      )
      return
    }
    throw new Error('statement semestinya ditolak tetapi berhasil')
  })
}

// Stub minimal auth Supabase (sama seperti check-rls.mjs).
await step('stub schema auth', () =>
  db.exec(`
    create schema auth;
    create table auth.users (
      id uuid primary key,
      email text unique,
      raw_user_meta_data jsonb
    );
    create function auth.uid() returns uuid
    language sql stable
    as $$
      select coalesce(
        nullif(current_setting('request.jwt.claim.sub', true), ''),
        (nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'sub')
      )::uuid
    $$;
  `),
)

await step('ekstensi plpgsql', () =>
  db.exec('create extension if not exists plpgsql'),
)

const migrationsDir = join(root, 'supabase', 'migrations')
const MIGRATION_0010 = '20261214090010_ttd_checklist.sql'
const allFiles = readdirSync(migrationsDir).sort()

for (const file of allFiles.filter((f) => f < MIGRATION_0010)) {
  await step(`migrasi ${file}`, () =>
    db.exec(readFileSync(join(migrationsDir, file), 'utf8')),
  )
}

const USER_A = '00000000-0000-4000-8000-00000000000a'
const USER_B = '00000000-0000-4000-8000-00000000000b'

await step('akun uji', () =>
  db.query(
    'insert into auth.users (id, email) values ($1,$2),($3,$4)',
    [USER_A, 'uji-a@contoh.test', USER_B, 'uji-b@contoh.test'],
  ),
)

// created_at terkontrol; harapan start_date dalam kalender WIB.
const backfillCases = [
  ['18:30Z = 01:30 WIB keesokan hari', '2026-12-15T18:30:00Z', '2026-12-16'],
  ['17:00Z = 00:00 WIB keesokan hari', '2026-12-15T17:00:00Z', '2026-12-16'],
  ['16:59Z = 23:59 WIB hari sama', '2026-12-15T16:59:00Z', '2026-12-15'],
  ['10:00Z = 17:00 WIB hari sama', '2026-12-15T10:00:00Z', '2026-12-15'],
  ['siang WIB', '2026-12-20T05:00:00Z', '2026-12-20'],
  ['malam WIB', '2026-12-20T14:00:00Z', '2026-12-20'],
]

const seeded = []
for (const [label, createdAt, expected] of backfillCases) {
  const { rows } = await db.query(
    `insert into public.ttd_schedules (user_id, preferred_day, created_at)
     values ($1, 1, $2) returning id`,
    [USER_A, createdAt],
  )
  seeded.push({ id: rows[0].id, label, expected })
}

await step(`migrasi ${MIGRATION_0010}`, () =>
  db.exec(readFileSync(join(migrationsDir, MIGRATION_0010), 'utf8')),
)

// 1 & 2. Backfill WIB (00:00–06:59 dan siang/malam)
for (const item of seeded) {
  await step(`backfill start_date WIB — ${item.label}`, async () => {
    const { rows } = await db.query(
      'select start_date::text as d from public.ttd_schedules where id = $1',
      [item.id],
    )
    assert(rows[0].d === item.expected, `dapat ${rows[0].d}, harap ${item.expected}`)
  })
}

// Default baru juga memakai kalender WIB.
await step('default start_date memakai kalender WIB', async () => {
  const { rows } = await db.query(
    `insert into public.ttd_schedules (user_id, preferred_day)
     values ($1, 1) returning start_date::text as d`,
    [USER_A],
  )
  const { rows: wib } = await db.query(
    "select (now() at time zone 'Asia/Jakarta')::date::text as d",
  )
  assert(rows[0].d === wib[0].d, `default ${rows[0].d} != WIB ${wib[0].d}`)
})

// Siapkan satu jadwal milik A (untuk log) dan satu milik B (referensi lintas-user).
const { rows: scheduleA } = await db.query(
  `insert into public.ttd_schedules (user_id, preferred_day, start_date)
   values ($1, 1, '2026-12-14') returning id`,
  [USER_A],
)
const { rows: scheduleB } = await db.query(
  `insert into public.ttd_schedules (user_id, preferred_day, start_date)
   values ($1, 1, '2026-12-14') returning id`,
  [USER_B],
)

// 3. Log dengan jadwal milik sendiri diterima.
await step('log dengan jadwal sendiri diterima', () =>
  db.query(
    `insert into public.ttd_logs (user_id, schedule_id, logged_date, status)
     values ($1, $2, '2026-12-14', 'taken')`,
    [USER_A, scheduleA[0].id],
  ),
)

// 4. Log yang merujuk jadwal pengguna lain ditolak database (FK, berbeda dari RLS).
await stepRejects(
  'log merujuk jadwal pengguna lain ditolak FK',
  `insert into public.ttd_logs (user_id, schedule_id, logged_date, status)
   values ($1, $2, '2026-12-15', 'taken')`,
  [USER_A, scheduleB[0].id],
  '23503',
)

// 5. schedule_id NULL tetap boleh dan riwayat bertahan setelah jadwal dihapus.
await step('log dengan schedule_id NULL diterima', () =>
  db.query(
    `insert into public.ttd_logs (user_id, schedule_id, logged_date, status)
     values ($1, null, '2026-12-16', 'taken')`,
    [USER_A],
  ),
)

await step('hapus jadwal mempertahankan riwayat log', async () => {
  await db.query('delete from public.ttd_schedules where id = $1', [
    scheduleA[0].id,
  ])
  const { rows } = await db.query(
    `select schedule_id, user_id, logged_date::text as d
     from public.ttd_logs where user_id = $1 and logged_date = '2026-12-14'`,
    [USER_A],
  )
  assert(rows.length === 1, 'log historis hilang setelah jadwal dihapus')
  assert(rows[0].schedule_id === null, 'schedule_id tidak dikosongkan')
  assert(rows[0].user_id === USER_A, 'user_id log berubah')
  assert(rows[0].d === '2026-12-14', 'logged_date log berubah')
})

// 6. Unique (user_id, logged_date) tetap berlaku.
await stepRejects(
  'unique (user_id, logged_date) ditegakkan',
  `insert into public.ttd_logs (user_id, schedule_id, logged_date, status)
   values ($1, null, '2026-12-16', 'taken')`,
  [USER_A],
  '23505',
)

// 7. Least privilege service_role.
await step('grant service_role sesuai least privilege', async () => {
  const { rows } = await db.query(`
    select
      has_table_privilege('service_role','public.ttd_schedules','select') as sc_s,
      has_table_privilege('service_role','public.ttd_schedules','insert') as sc_i,
      has_table_privilege('service_role','public.ttd_schedules','update') as sc_u,
      has_table_privilege('service_role','public.ttd_schedules','delete') as sc_d,
      has_table_privilege('service_role','public.ttd_logs','select') as sl_s,
      has_table_privilege('service_role','public.ttd_logs','insert') as sl_i,
      has_table_privilege('service_role','public.ttd_logs','update') as sl_u,
      has_table_privilege('service_role','public.ttd_logs','delete') as sl_d
  `)
  const r = rows[0]
  assert(r.sc_s && r.sc_i && r.sc_u && !r.sc_d, 'jadwal: expect s/i/u tanpa d')
  assert(r.sl_s && r.sl_i && r.sl_u && r.sl_d, 'log: expect s/i/u/d')
})

// 8. anon tanpa akses; authenticated tetap s/i/u/d (tak berubah dari 0002).
await step('anon tanpa akses; authenticated tetap penuh', async () => {
  const { rows } = await db.query(`
    select
      has_table_privilege('anon','public.ttd_schedules','select') as an_sc,
      has_table_privilege('anon','public.ttd_logs','select') as an_lc,
      has_table_privilege('authenticated','public.ttd_schedules','select') as au_sc,
      has_table_privilege('authenticated','public.ttd_schedules','insert') as au_si,
      has_table_privilege('authenticated','public.ttd_schedules','update') as au_su,
      has_table_privilege('authenticated','public.ttd_schedules','delete') as au_sd,
      has_table_privilege('authenticated','public.ttd_logs','select') as au_lc,
      has_table_privilege('authenticated','public.ttd_logs','insert') as au_li,
      has_table_privilege('authenticated','public.ttd_logs','update') as au_lu,
      has_table_privilege('authenticated','public.ttd_logs','delete') as au_ld
  `)
  const r = rows[0]
  assert(!r.an_sc && !r.an_lc, 'anon masih punya akses ttd')
  assert(
    r.au_sc && r.au_si && r.au_su && r.au_sd && r.au_lc && r.au_li && r.au_lu && r.au_ld,
    'authenticated kehilangan akses',
  )
})

await step('RLS aktif pada tabel TTD', async () => {
  const { rows } = await db.query(
    `select tablename from pg_tables
     where schemaname = 'public'
       and tablename in ('ttd_schedules','ttd_logs')
       and rowsecurity = false`,
  )
  assert(rows.length === 0, `RLS nonaktif: ${rows.map((r) => r.tablename).join(', ')}`)
})

await db.close()

if (failures > 0) {
  console.error(`\n${failures} pemeriksaan migration 0010 GAGAL`)
  process.exit(1)
}
console.log('\nOK   semua pemeriksaan migration 0010 lulus')
