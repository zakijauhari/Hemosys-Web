import { spawn, spawnSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { join, resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import assert from 'node:assert/strict'
import { createMockSupabase } from './mock-supabase.mjs'

// Uji runtime lokal: Wrangler Pages dev (Functions asli) + mock Supabase.
// Mock hanya mensimulasikan Auth/PostgREST/Auth Admin API; kode backend yang
// diuji adalah implementasi sebenarnya. Hasil ini BUKAN bukti Supabase nyata.

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const dist = join(root, 'dist', 'index.html')
if (!existsSync(dist)) {
  console.error('dist/index.html tidak ada. Jalankan "npm run build" dulu.')
  process.exit(1)
}

const USER_A = '00000000-0000-4000-8000-00000000000a'
const USER_B = '00000000-0000-4000-8000-00000000000b'
const USER_C = '00000000-0000-4000-8000-00000000000c'
const USER_D = '00000000-0000-4000-8000-00000000000d'

function base64Url(value) {
  return Buffer.from(value).toString('base64url')
}

function token(sub, payload = {}) {
  const header = base64Url(JSON.stringify({ alg: 'HS256', typ: 'JWT' }))
  const body = base64Url(JSON.stringify({ sub, role: 'authenticated', ...payload }))
  return `${header}.${body}.tanda-tangan-mock`
}

const nowSeconds = Math.floor(Date.now() / 1000)
const FAIL_REQUEST_ID = '00000000-0000-4000-8000-0000000000f0'
const tokens = {
  aFresh: token(USER_A, { auth_time: nowSeconds }),
  aStale: token(USER_A, { auth_time: nowSeconds - 3600 }),
  aNoAuthTime: token(USER_A, { iat: nowSeconds }),
  bFresh: token(USER_B, { auth_time: nowSeconds }),
  cAdmin: token(USER_C, { auth_time: nowSeconds }),
  dSuper: token(USER_D, { auth_time: nowSeconds }),
}

const mock = createMockSupabase()
const mockUrl = await mock.listen(0)
const port = 8799
const base = `http://127.0.0.1:${port}`

const wranglerBin = join(root, 'node_modules', 'wrangler', 'bin', 'wrangler.js')
const wrangler = spawn(
  process.execPath,
  [
    wranglerBin,
    'pages',
    'dev',
    'dist',
    '--ip',
    '127.0.0.1',
    '--port',
    String(port),
    '--binding',
    `SUPABASE_URL=${mockUrl}`,
    '--binding',
    'SUPABASE_SERVICE_ROLE_KEY=local-mock-service-role-key',
    '--log-level',
    'warn',
  ],
  { cwd: root, stdio: ['ignore', 'pipe', 'pipe'] },
)

let wranglerOutput = ''
wrangler.stdout.on('data', (data) => {
  wranglerOutput += data.toString()
})
wrangler.stderr.on('data', (data) => {
  wranglerOutput += data.toString()
})

function stop() {
  if (process.platform === 'win32') {
    spawnSync('taskkill', ['/pid', String(wrangler.pid), '/T', '/F'], {
      stdio: 'ignore',
    })
  } else {
    wrangler.kill('SIGTERM')
  }
}

async function waitForServer() {
  for (let attempt = 0; attempt < 120; attempt += 1) {
    if (wrangler.exitCode !== null) {
      throw new Error(`Wrangler berhenti dini:\n${wranglerOutput}`)
    }
    try {
      const response = await fetch(`${base}/`)
      if (response.ok) return
    } catch {
      // belum siap
    }
    await new Promise((resolve) => setTimeout(resolve, 500))
  }
  throw new Error(`Wrangler tidak siap:\n${wranglerOutput}`)
}

async function call(path, { method = 'GET', token: bearer, body, rawBody } = {}) {
  const headers = {}
  if (bearer) headers.Authorization = `Bearer ${bearer}`
  if (body !== undefined || rawBody !== undefined) {
    headers['content-type'] = 'application/json'
  }
  const response = await fetch(`${base}${path}`, {
    method,
    headers,
    body: rawBody ?? (body === undefined ? undefined : JSON.stringify(body)),
  })
  const text = await response.text()
  let data
  try {
    data = JSON.parse(text)
  } catch {
    data = text
  }
  return { status: response.status, data, headers: response.headers }
}

function validAnswers(overrides = {}) {
  return {
    q1: 14,
    q2: 'ya',
    q3: 12,
    q4: 'tidak_pernah',
    q5: 'tidak_pernah',
    q6: 'tidak_pernah',
    q7: 'tidak_pernah',
    q8: 'setiap_hari',
    q9: 'setiap_hari',
    q10: 'setiap_hari',
    q11: 'tidak_pernah',
    q12: 'tidak',
    q13: 'tidak_pernah',
    q14: 'ya',
    q15: 'tidak',
    q16: 'ya',
    q17: 'selalu_rutin',
    q18: 'tidak',
    q19: { hb_g_dl: null, examination_date: null },
    q20: { weight_kg: null, height_cm: null, muac_cm: null },
    ...overrides,
  }
}

function postScreening(token, clientRequestId, answers, extra = {}) {
  return call('/api/screenings', {
    method: 'POST',
    token,
    body: { client_request_id: clientRequestId, answers, ...extra },
  })
}

const results = []
async function test(name, fn) {
  try {
    await fn()
    results.push({ name, ok: true })
    console.log(`OK   ${name}`)
  } catch (error) {
    results.push({ name, ok: false, error })
    console.error(`FAIL ${name}`)
    console.error(`     ${error instanceof Error ? error.message : String(error)}`)
  }
}

try {
  await waitForServer()

  await test('routing statis: GET / menyajikan frontend', async () => {
    const response = await fetch(`${base}/`)
    assert.equal(response.status, 200)
    assert.match(await response.text(), /SIRANI/)
  })

  for (const deepLink of [
    '/login',
    '/auth/callback',
    '/reset-password',
    '/consent',
    '/privacy',
    '/dashboard',
  ]) {
    await test(`SPA fallback ${deepLink} => index.html 200`, async () => {
      const response = await fetch(`${base}${deepLink}`)
      assert.equal(response.status, 200)
      assert.match(response.headers.get('content-type') ?? '', /text\/html/)
      assert.match(await response.text(), /SIRANI/)
    })
  }

  await test('static asset tetap dilayani sebagai aset', async () => {
    const response = await fetch(`${base}/favicon.svg`)
    assert.equal(response.status, 200)
    assert.match(response.headers.get('content-type') ?? '', /xml|svg/)
  })

  await test('security headers diterapkan pada halaman statis', async () => {
    const response = await fetch(`${base}/`)
    assert.equal(response.headers.get('x-content-type-options'), 'nosniff')
    assert.equal(response.headers.get('x-frame-options'), 'DENY')
    assert.equal(
      response.headers.get('referrer-policy'),
      'strict-origin-when-cross-origin',
    )
    assert.ok(response.headers.get('strict-transport-security'))
    assert.match(
      response.headers.get('content-security-policy') ?? '',
      /default-src 'self'/,
    )
  })

  await test('security headers diterapkan pada respons API', async () => {
    const response = await call('/api/account/age-band')
    assert.equal(response.headers.get('x-content-type-options'), 'nosniff')
    assert.equal(response.headers.get('referrer-policy'), 'no-referrer')
  })

  await test('health endpoint => 200 minimal tanpa data sensitif', async () => {
    const response = await call('/api/health')
    assert.equal(response.status, 200)
    assert.deepEqual(Object.keys(response.data).sort(), [
      'service',
      'status',
      'time',
    ])
    assert.equal(response.data.status, 'ok')
    const text = JSON.stringify(response.data)
    assert.equal(text.includes('SUPABASE'), false)
    assert.equal(text.includes('rahasia'), false)
  })

  await test('rate limit tanpa binding => fail open, request tetap diproses', async () => {
    const response = await call('/api/account/age-band', { token: tokens.bFresh })
    assert.equal(response.status, 200)
  })

  await test('account age-band tanpa token => 401', async () => {
    const response = await call('/api/account/age-band')
    assert.equal(response.status, 401)
  })

  await test('account age-band GET milik sendiri => 200', async () => {
    const response = await call('/api/account/age-band', { token: tokens.aFresh })
    assert.equal(response.status, 200)
    assert.equal(response.data.age_band, null)
  })

  await test('account age-band PUT nilai invalid => 400', async () => {
    const response = await call('/api/account/age-band', {
      method: 'PUT',
      token: tokens.aFresh,
      body: { age_band: 'balita' },
    })
    assert.equal(response.status, 400)
  })

  await test('account age-band PUT valid => 200 dan tersimpan', async () => {
    const saved = await call('/api/account/age-band', {
      method: 'PUT',
      token: tokens.aFresh,
      body: { age_band: '12_15' },
    })
    assert.equal(saved.status, 200)
    assert.equal(saved.data.age_band, '12_15')
    const read = await call('/api/account/age-band', { token: tokens.aFresh })
    assert.equal(read.data.age_band, '12_15')
  })

  await test('consent GET awal => 200 belum disetujui', async () => {
    const response = await call('/api/account/consent', {
      token: tokens.aFresh,
    })
    assert.equal(response.status, 200)
    assert.equal(response.data.can_use_health_data, false)
    assert.equal(response.data.notice.version, 'sirani-privacy-2026-12-draft')
  })

  await test('consent POST versi notis salah => 409', async () => {
    const response = await call('/api/account/consent', {
      method: 'POST',
      token: tokens.aFresh,
      body: {
        notice_version: 'versi-lama',
        service: true,
        health_data: true,
      },
    })
    assert.equal(response.status, 409)
  })

  await test('consent POST valid => 200 dan data kesehatan diizinkan', async () => {
    const response = await call('/api/account/consent', {
      method: 'POST',
      token: tokens.aFresh,
      body: {
        notice_version: 'sirani-privacy-2026-12-draft',
        service: true,
        health_data: true,
      },
    })
    assert.equal(response.status, 200)
    assert.equal(response.data.can_use_health_data, true)
    const purposes = mock.state.consentRecords
      .filter((record) => record.user_id === USER_A)
      .map((record) => record.purpose)
      .sort()
    assert.deepEqual(purposes, ['health_data', 'service'])
  })

  await test('account deletion GET milik sendiri => 200 kosong', async () => {
    const response = await call('/api/account/deletion-request', {
      token: tokens.aFresh,
    })
    assert.equal(response.status, 200)
    assert.deepEqual(response.data.items, [])
  })

  await test('account deletion POST tanpa auth_time/amr => 403', async () => {
    const response = await call('/api/account/deletion-request', {
      method: 'POST',
      token: tokens.aNoAuthTime,
      body: { confirmation: 'HAPUS AKUN' },
    })
    assert.equal(response.status, 403)
  })

  await test('account deletion POST auth_time lama => 403', async () => {
    const response = await call('/api/account/deletion-request', {
      method: 'POST',
      token: tokens.aStale,
      body: { confirmation: 'HAPUS AKUN' },
    })
    assert.equal(response.status, 403)
  })

  await test('account deletion POST frasa salah => 400', async () => {
    const response = await call('/api/account/deletion-request', {
      method: 'POST',
      token: tokens.aFresh,
      body: { confirmation: 'hapus' },
    })
    assert.equal(response.status, 400)
  })

  let requestId
  await test('account deletion POST valid => 202 pending + audit', async () => {
    const auditBefore = mock.state.auditLogs.length
    const response = await call('/api/account/deletion-request', {
      method: 'POST',
      token: tokens.aFresh,
      body: { confirmation: 'HAPUS AKUN', reason_code: 'privacy' },
    })
    assert.equal(response.status, 202)
    assert.equal(response.data.request.status, 'pending')
    assert.equal(mock.state.auditLogs.length, auditBefore + 1)
    requestId = response.data.request.id
  })

  await test('account deletion POST duplikat pending => 409', async () => {
    const response = await call('/api/account/deletion-request', {
      method: 'POST',
      token: tokens.aFresh,
      body: { confirmation: 'HAPUS AKUN' },
    })
    assert.equal(response.status, 409)
  })

  await test('admin deletion list oleh admin biasa => 403', async () => {
    const response = await call('/api/admin/deletion-requests', {
      token: tokens.cAdmin,
    })
    assert.equal(response.status, 403)
  })

  await test('admin deletion list oleh super_admin => 200 + audit', async () => {
    const auditBefore = mock.state.auditLogs.length
    const response = await call('/api/admin/deletion-requests', {
      token: tokens.dSuper,
    })
    assert.equal(response.status, 200)
    assert.equal(response.data.items.length, 1)
    assert.equal(response.data.pagination.total, 1)
    assert.equal(mock.state.auditLogs.length, auditBefore + 1)
  })

  await test('admin respondents tanpa token => 401', async () => {
    const response = await call('/api/admin/respondents')
    assert.equal(response.status, 401)
  })

  await test('admin respondents oleh super_admin => 200', async () => {
    const response = await call('/api/admin/respondents', { token: tokens.dSuper })
    assert.equal(response.status, 200)
    assert.equal(response.data.items.length, 1)
  })

  await test('admin screening detail ID invalid => 400 sebelum auth', async () => {
    const response = await call('/api/admin/screenings/bukan-uuid')
    assert.equal(response.status, 400)
  })

  await test('admin screening detail valid => 200', async () => {
    const sessionId = mock.state.sessions[0].id
    const response = await call(`/api/admin/screenings/${sessionId}`, {
      token: tokens.dSuper,
    })
    assert.equal(response.status, 200)
    assert.equal(response.data.session.id, sessionId)
    assert.deepEqual(response.data.answers, [])
    assert.equal(response.data.result, null)
    assert.equal(response.data.result_status, 'not_recorded')
    assert.equal(response.data.explanation, null)
  })

  // ============================================================
  // Skrining pengguna (Stage 4.4)
  // ============================================================
  const requestA = crypto.randomUUID()
  let screeningA
  let screeningResultA

  await test('screening POST tanpa token => 401', async () => {
    const response = await call('/api/screenings', {
      method: 'POST',
      body: { client_request_id: requestA, answers: validAnswers() },
    })
    assert.equal(response.status, 401)
  })

  await test('screening POST token tidak valid => 401', async () => {
    const response = await postScreening(
      token('00000000-0000-4000-8000-0000000000f0'),
      requestA,
      validAnswers(),
    )
    assert.equal(response.status, 401)
  })

  await test('screening POST tanpa consent => 403', async () => {
    const response = await postScreening(
      tokens.bFresh,
      crypto.randomUUID(),
      validAnswers(),
    )
    assert.equal(response.status, 403)
  })

  await test('screening POST valid => 201 dan jawaban tersimpan', async () => {
    const response = await postScreening(tokens.aFresh, requestA, validAnswers())
    assert.equal(response.status, 201)
    assert.equal(response.data.session.status, 'submitted')
    assert.ok(response.data.session.id)
    screeningA = response.data.session.id
    screeningResultA = response.data.result
    assert.equal(response.data.result_status, 'available')
    assert.equal(response.data.result.scope_status, 'in_scope')
    assert.equal(response.data.result.pregnancy_status, 'not_assessed')
    assert.equal(response.data.session.questionnaire_version, '1.1')
    assert.equal(response.data.session.ruleset_version, 'hemosys-ruleset/1.0.0')
    const answerCount = mock.state.answers.filter(
      (answer) => answer.session_id === screeningA,
    ).length
    assert.equal(answerCount, 18)
    assert.ok(Array.isArray(mock.state.lastRpcPayload?.p_answers?.rows))
    assert.equal(mock.state.lastRpcPayload.p_answers.rows.length, 18)
    const resultRow = mock.state.results.find(
      (row) => row.session_id === screeningA,
    )
    assert.equal(resultRow.engine_version, 'hemosys-engine/1.0.0')
    assert.equal(resultRow.contract_version, 'hemosys-result/1.0')
    const q1 = mock.state.answers.find(
      (answer) => answer.session_id === screeningA && answer.question_number === 1,
    )
    const q2 = mock.state.answers.find(
      (answer) => answer.session_id === screeningA && answer.question_number === 2,
    )
    assert.equal(q1.numeric_value, 14)
    assert.equal(q2.answer_code, 'ya')
  })

  await test('screening POST ulang idempoten => 200 tanpa duplikasi', async () => {
    const sessionsBefore = mock.state.sessions.length
    const response = await postScreening(tokens.aFresh, requestA, validAnswers())
    assert.equal(response.status, 200)
    assert.equal(response.data.duplicate, true)
    assert.equal(response.data.session.id, screeningA)
    assert.equal(response.data.result_status, 'available')
    assert.deepEqual(response.data.result, screeningResultA)
    assert.equal(mock.state.sessions.length, sessionsBefore)
    const resultRow = mock.state.results.find(
      (row) => row.session_id === screeningA,
    )
    assert.equal(resultRow.engine_version, 'hemosys-engine/1.0.0')
    assert.equal(resultRow.ruleset_version, 'hemosys-ruleset/1.0.0')
  })

  await test('screening GET riwayat milik sendiri => 200 berisi sesi baru', async () => {
    const response = await call('/api/screenings', { token: tokens.aFresh })
    assert.equal(response.status, 200)
    const item = response.data.items.find((entry) => entry.id === screeningA)
    assert.ok(item)
    assert.equal(item.has_result, true)
    assert.equal(Object.hasOwn(item, 'result'), false)
    assert.equal(response.data.pagination.page, 1)
  })

  await test('screening GET detail milik sendiri => 200 + jawaban', async () => {
    const response = await call(`/api/screenings/${screeningA}`, {
      token: tokens.aFresh,
    })
    assert.equal(response.status, 200)
    assert.equal(response.data.session.id, screeningA)
    assert.equal(response.data.answers.length, 18)
    assert.equal(response.data.result_status, 'available')
    assert.deepEqual(response.data.result, screeningResultA)
    const q19 = response.data.answers.find(
      (answer) => answer.question_number === 19,
    )
    assert.equal(q19, undefined)
  })

  await test('screening GET detail pengguna lain => 404', async () => {
    const otherId = mock.state.sessions[0].id
    const response = await call(`/api/screenings/${otherId}`, {
      token: tokens.aFresh,
    })
    assert.equal(response.status, 404)
  })

  await test('screening POST user_id palsu ditolak => 400', async () => {
    const response = await postScreening(
      tokens.aFresh,
      crypto.randomUUID(),
      validAnswers({ user_id: USER_B }),
    )
    assert.equal(response.status, 400)
  })

  await test('screening POST Q1–Q18 kosong => 400', async () => {
    const sessionsBefore = mock.state.sessions.length
    const response = await postScreening(tokens.aFresh, crypto.randomUUID(), {})
    assert.equal(response.status, 400)
    assert.equal(mock.state.sessions.length, sessionsBefore)
  })

  await test('screening POST opsi tidak valid => 400', async () => {
    const response = await postScreening(
      tokens.aFresh,
      crypto.randomUUID(),
      validAnswers({ q4: 'selalu' }),
    )
    assert.equal(response.status, 400)
  })

  await test('screening POST Q19/Q20 kosong => 201', async () => {
    const response = await postScreening(
      tokens.aFresh,
      crypto.randomUUID(),
      validAnswers(),
    )
    assert.equal(response.status, 201)
  })

  await test('screening POST Q19/Q20 parsial => 201', async () => {
    const response = await postScreening(
      tokens.aFresh,
      crypto.randomUUID(),
      validAnswers({
        q19: { hb_g_dl: 11.5, examination_date: '2026-12-10' },
        q20: { weight_kg: 45.5, height_cm: 152, muac_cm: null },
      }),
    )
    assert.equal(response.status, 201)
    const answers = mock.state.answers.filter(
      (answer) => answer.session_id === response.data.session.id,
    )
    assert.equal(answers.length, 22)
  })

  await test('screening POST field top-level tidak dikenal => 400', async () => {
    const response = await postScreening(
      tokens.aFresh,
      crypto.randomUUID(),
      validAnswers(),
      { catatan: 'tambahan' },
    )
    assert.equal(response.status, 400)
  })

  await test('screening POST metadata dari klien ditolak => 400', async () => {
    const response = await postScreening(
      tokens.aFresh,
      crypto.randomUUID(),
      validAnswers(),
      {
        result: { scope_status: 'in_scope' },
        engine_version: 'hemosys-engine/palsu',
        ruleset_version: 'hemosys-ruleset/palsu',
        contract_version: 'hemosys-result/9.9',
      },
    )
    assert.equal(response.status, 400)
  })

  await test('screening POST duplikat sesi lama => not_recorded tanpa backfill', async () => {
    const legacyRequest = crypto.randomUUID()
    const legacyId = crypto.randomUUID()
    const createdAt = new Date().toISOString()
    mock.state.sessions.push({
      id: legacyId,
      user_id: USER_A,
      questionnaire_code: 'SIRANI',
      questionnaire_version: '1.0',
      ruleset_version: '0.0-pending',
      status: 'submitted',
      submitted_at: createdAt,
      created_at: createdAt,
      client_request_id: legacyRequest,
    })

    const response = await postScreening(tokens.aFresh, legacyRequest, validAnswers())
    assert.equal(response.status, 200)
    assert.equal(response.data.duplicate, true)
    assert.equal(response.data.session.id, legacyId)
    assert.equal(response.data.result, null)
    assert.equal(response.data.result_status, 'not_recorded')
    assert.equal(
      mock.state.results.filter((row) => row.session_id === legacyId).length,
      0,
    )
  })

  await test('screening GET detail sesi lama => not_recorded', async () => {
    const legacyRequest = crypto.randomUUID()
    const sessionId = crypto.randomUUID()
    const createdAt = new Date().toISOString()
    mock.state.sessions.push({
      id: sessionId,
      user_id: USER_A,
      questionnaire_code: 'SIRANI',
      questionnaire_version: '1.0',
      ruleset_version: '0.0-pending',
      status: 'submitted',
      submitted_at: createdAt,
      created_at: createdAt,
      client_request_id: legacyRequest,
    })

    const response = await call(`/api/screenings/${sessionId}`, {
      token: tokens.aFresh,
    })
    assert.equal(response.status, 200)
    assert.equal(response.data.result, null)
    assert.equal(response.data.result_status, 'not_recorded')
  })

  await test('screening GET detail kontrak tidak didukung => unavailable', async () => {
    const sessionId = crypto.randomUUID()
    const createdAt = new Date().toISOString()
    mock.state.sessions.push({
      id: sessionId,
      user_id: USER_A,
      questionnaire_code: 'SIRANI',
      questionnaire_version: '1.1',
      ruleset_version: 'hemosys-ruleset/1.0.0',
      status: 'submitted',
      submitted_at: createdAt,
      created_at: createdAt,
      client_request_id: null,
    })
    mock.state.results.push({
      id: crypto.randomUUID(),
      session_id: sessionId,
      engine_version: 'hemosys-engine/1.0.0',
      ruleset_version: 'hemosys-ruleset/1.0.0',
      contract_version: 'hemosys-result/9.9',
      result: { scope_status: 'in_scope' },
      created_at: createdAt,
    })

    const response = await call(`/api/screenings/${sessionId}`, {
      token: tokens.aFresh,
    })
    assert.equal(response.status, 200)
    assert.equal(response.data.result, null)
    assert.equal(response.data.result_status, 'unavailable')
  })

  await test('screening GET detail JSON tidak valid => unavailable', async () => {
    const sessionId = crypto.randomUUID()
    const createdAt = new Date().toISOString()
    mock.state.sessions.push({
      id: sessionId,
      user_id: USER_A,
      questionnaire_code: 'SIRANI',
      questionnaire_version: '1.1',
      ruleset_version: 'hemosys-ruleset/1.0.0',
      status: 'submitted',
      submitted_at: createdAt,
      created_at: createdAt,
      client_request_id: null,
    })
    mock.state.results.push({
      id: crypto.randomUUID(),
      session_id: sessionId,
      engine_version: 'hemosys-engine/1.0.0',
      ruleset_version: 'hemosys-ruleset/1.0.0',
      contract_version: 'hemosys-result/1.0',
      result: { scope_status: 'in_scope' },
      created_at: createdAt,
    })

    const response = await call(`/api/screenings/${sessionId}`, {
      token: tokens.aFresh,
    })
    assert.equal(response.status, 200)
    assert.equal(response.data.result, null)
    assert.equal(response.data.result_status, 'unavailable')
  })

  await test('screening POST body JSON rusak => 400', async () => {
    const response = await call('/api/screenings', {
      method: 'POST',
      token: tokens.aFresh,
      rawBody: '{',
    })
    assert.equal(response.status, 400)
  })

  await test('screening POST kegagalan database => 500 bukan sukses', async () => {
    const response = await postScreening(
      tokens.aFresh,
      FAIL_REQUEST_ID,
      validAnswers(),
    )
    assert.equal(response.status, 500)
    const payload = JSON.stringify(response.data)
    assert.equal(payload.includes('hb'), false)
    assert.equal(payload.includes('reported_frequent'), false)
  })

  await test('screening explanation tanpa token => 401', async () => {
    const response = await call(`/api/screenings/${screeningA}/explanation`, {
      method: 'POST',
    })
    assert.equal(response.status, 401)
  })

  await test('screening explanation pengguna lain => 404', async () => {
    const otherId = mock.state.sessions[0].id
    const response = await call(`/api/screenings/${otherId}/explanation`, {
      method: 'POST',
      token: tokens.aFresh,
    })
    assert.equal(response.status, 404)
  })

  await test('screening explanation milik sendiri => deterministic', async () => {
    const response = await call(`/api/screenings/${screeningA}/explanation`, {
      method: 'POST',
      token: tokens.aFresh,
    })
    assert.equal(response.status, 200)
    assert.equal(response.data.explanation_source, 'deterministic')
    assert.equal(typeof response.data.summary, 'string')
    assert.ok(Array.isArray(response.data.findings_explained))
    assert.ok(Array.isArray(response.data.education_links))
    assert.ok(Array.isArray(response.data.next_steps))
    assert.equal(
      response.data.disclaimer,
      'Hasil ini merupakan skrining awal, bukan diagnosis.',
    )
    assert.equal(JSON.stringify(response.data).includes('deepseek'), false)
    assert.equal(JSON.stringify(response.data).includes('mimo'), false)
  })

  await test('screening explanation sesi tanpa result => 409', async () => {
    const legacyRequest = crypto.randomUUID()
    const legacyId = crypto.randomUUID()
    const createdAt = new Date().toISOString()
    mock.state.sessions.push({
      id: legacyId,
      user_id: USER_A,
      questionnaire_code: 'SIRANI',
      questionnaire_version: '1.0',
      ruleset_version: '0.0-pending',
      status: 'submitted',
      submitted_at: createdAt,
      created_at: createdAt,
      client_request_id: legacyRequest,
    })

    const response = await call(`/api/screenings/${legacyId}/explanation`, {
      method: 'POST',
      token: tokens.aFresh,
    })
    assert.equal(response.status, 409)
  })

  await test('screening explanation tidak mengubah detail/result', async () => {
    const before = await call(`/api/screenings/${screeningA}`, {
      token: tokens.aFresh,
    })
    const explanation = await call(
      `/api/screenings/${screeningA}/explanation`,
      { method: 'POST', token: tokens.aFresh },
    )
    const after = await call(`/api/screenings/${screeningA}`, {
      token: tokens.aFresh,
    })
    assert.equal(explanation.status, 200)
    assert.deepEqual(after.data, before.data)
  })

  await test('admin deletion action invalid => 400 sebelum auth', async () => {
    const response = await call(`/api/admin/deletion-requests/${requestId}`, {
      method: 'POST',
      token: tokens.dSuper,
      body: { action: 'hapus-sekarang' },
    })
    assert.equal(response.status, 400)
  })

  await test('admin approve oleh admin biasa => 403 tanpa audit', async () => {
    const auditBefore = mock.state.auditLogs.length
    const response = await call(`/api/admin/deletion-requests/${requestId}`, {
      method: 'POST',
      token: tokens.cAdmin,
      body: { action: 'approve' },
    })
    assert.equal(response.status, 403)
    assert.equal(mock.state.auditLogs.length, auditBefore)
  })

  await test('admin approve oleh super_admin => 200 completed + deleteUser', async () => {
    const auditBefore = mock.state.auditLogs.length
    const response = await call(`/api/admin/deletion-requests/${requestId}`, {
      method: 'POST',
      token: tokens.dSuper,
      body: { action: 'approve' },
    })
    assert.equal(response.status, 200)
    assert.equal(response.data.request.status, 'completed')
    assert.equal(mock.state.auditLogs.length, auditBefore + 1)
    assert.ok(mock.state.deletedUsers.has(USER_A))
  })

  await test('admin approve ulang => idempotent 200 completed', async () => {
    const response = await call(`/api/admin/deletion-requests/${requestId}`, {
      method: 'POST',
      token: tokens.dSuper,
      body: { action: 'approve' },
    })
    assert.equal(response.status, 200)
    assert.equal(response.data.request.status, 'completed')
  })

  await test('admin reconcile status completed => no-op 200', async () => {
    const response = await call(`/api/admin/deletion-requests/${requestId}`, {
      method: 'POST',
      token: tokens.dSuper,
      body: { action: 'reconcile' },
    })
    assert.equal(response.status, 200)
    assert.equal(response.data.request.status, 'completed')
  })

  await test('akun yang dihapus tidak bisa memakai token lama => 401', async () => {
    const response = await call('/api/account/age-band', { token: tokens.aFresh })
    assert.equal(response.status, 401)
  })

  let bRequestId
  await test('cancel alur: pengguna B membuat lalu membatalkan => 200', async () => {
    const created = await call('/api/account/deletion-request', {
      method: 'POST',
      token: tokens.bFresh,
      body: { confirmation: 'HAPUS AKUN', reason_code: 'other' },
    })
    assert.equal(created.status, 202)
    bRequestId = created.data.request.id

    const cancelled = await call('/api/account/deletion-request', {
      method: 'DELETE',
      token: tokens.bFresh,
    })
    assert.equal(cancelled.status, 200)
    assert.equal(cancelled.data.request.status, 'cancelled')
  })

  await test('body JSON rusak => 400', async () => {
    const response = await call('/api/account/deletion-request', {
      method: 'POST',
      token: tokens.bFresh,
      rawBody: '{',
    })
    assert.equal(response.status, 400)
  })

  await test('endpoint API tidak dikenal => 404 JSON, bukan SPA index.html', async () => {
    const response = await call('/api/tidak-ada')
    assert.equal(response.status, 404)
    assert.match(response.headers.get('content-type') ?? '', /application\/json/)
    assert.equal(typeof response.data, 'object')
    assert.equal(response.data.error, 'Endpoint tidak ditemukan')
  })

  await test('cancel tanpa pending => 404', async () => {
    const response = await call('/api/account/deletion-request', {
      method: 'DELETE',
      token: tokens.bFresh,
    })
    assert.equal(response.status, 404)
    assert.ok(bRequestId)
  })
} finally {
  stop()
  await mock.close()
}

const failed = results.filter((result) => !result.ok)
console.log('')
console.log(`${results.length - failed.length}/${results.length} pemeriksaan runtime lulus`)
if (failed.length > 0) process.exit(1)
