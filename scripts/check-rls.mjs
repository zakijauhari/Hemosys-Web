// Pemeriksaan lokal migrasi + RLS tanpa Supabase/Docker.
// Menjalankan migrasi SQL di Postgres WASM (PGlite) dengan stub auth,
// lalu mengeksekusi supabase/tests/rls_checks.sql.
// Batasan: bukan pengganti uji di proyek Supabase; auth.uid() di sini tiruan.

import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { PGlite } from '@electric-sql/pglite'

const root = fileURLToPath(new URL('..', import.meta.url))
const db = new PGlite()

async function step(label, fn) {
  try {
    await fn()
    console.log(`OK   ${label}`)
  } catch (error) {
    console.error(`FAIL ${label}`)
    console.error(error.message)
    await db.close()
    process.exit(1)
  }
}

// Stub minimal auth Supabase: auth.users + auth.uid() dari JWT claims.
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

await step('ekstensi plpgsql', () => db.exec('create extension if not exists plpgsql'))

const migrationsDir = join(root, 'supabase', 'migrations')
for (const file of readdirSync(migrationsDir).sort()) {
  await step(`migrasi ${file}`, () =>
    db.exec(readFileSync(join(migrationsDir, file), 'utf8')),
  )
}

const testUsers = [
  ['00000000-0000-4000-8000-00000000000a', 'uji-a@contoh.test'],
  ['00000000-0000-4000-8000-00000000000b', 'uji-b@contoh.test'],
  ['00000000-0000-4000-8000-00000000000c', 'uji-c@contoh.test'],
  ['00000000-0000-4000-8000-00000000000d', 'uji-d@contoh.test'],
]

await step('akun uji (trigger profil)', () =>
  db.query('insert into auth.users (id, email) values ($1,$2),($3,$4),($5,$6),($7,$8)', testUsers.flat()),
)

await step('semua tabel public ber-RLS', async () => {
  const { rows } = await db.query(
    "select tablename from pg_tables where schemaname = 'public' and rowsecurity = false order by 1",
  )
  if (rows.length > 0) {
    throw new Error(`RLS belum aktif: ${rows.map((r) => r.tablename).join(', ')}`)
  }
})

await step('skenario RLS (supabase/tests/rls_checks.sql)', () =>
  db.exec(readFileSync(join(root, 'supabase', 'tests', 'rls_checks.sql'), 'utf8')),
)

console.log('OK   semua pemeriksaan lokal lulus')
await db.close()
