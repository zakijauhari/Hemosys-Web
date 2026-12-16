import { createServer } from 'node:http'
import { pathToFileURL } from 'node:url'

// Mock minimal Supabase untuk pengujian integrasi LOKAL saja.
// Bukan pengganti Supabase: Auth, PostgREST, dan Auth Admin API di sini
// disederhanakan. Jangan dipakai di production.

const USER_A = '00000000-0000-4000-8000-00000000000a'
const USER_B = '00000000-0000-4000-8000-00000000000b'
const USER_C = '00000000-0000-4000-8000-00000000000c'
const USER_D = '00000000-0000-4000-8000-00000000000d'

const EMAILS = {
  [USER_A]: 'uji-a@contoh.test',
  [USER_B]: 'uji-b@contoh.test',
  [USER_C]: 'uji-c@contoh.test',
  [USER_D]: 'uji-d@contoh.test',
}

const ROLES = {
  [USER_C]: 'admin',
  [USER_D]: 'super_admin',
}

// Kredensial lokal eksplisit untuk pengujian UI. Mock tidak pernah membuat
// sesi otomatis; pengguna tetap harus login melalui formulir.
const MOCK_PASSWORD = 'Uji12345!'

const ALLOWED_ORIGINS = new Set([
  'http://127.0.0.1:5173',
  'http://localhost:5173',
  'http://127.0.0.1:8788',
  'http://localhost:8788',
])

// Suntikan kegagalan DB khusus untuk pengujian runtime: client_request_id ini
// membuat RPC mock mengembalikan 500 sehingga endpoint dipaksa tidak memberi
// respons sukses.
const FAIL_CLIENT_REQUEST_ID = '00000000-0000-4000-8000-0000000000f0'

function nowIso() {
  return new Date().toISOString()
}

function tokenFor(user, expiresAt) {
  const header = Buffer.from(
    JSON.stringify({ alg: 'none', typ: 'JWT' }),
  ).toString('base64url')
  // Supabase menandai reautentikasi lewat auth_time/amr; mock menyertakannya
  // agar alur hapus akun dapat diuji. Mock me-refresh auth_time pada refresh
  // token, sedangkan Supabase asli mempertahankan waktu autentikasi awal.
  const authenticatedAt = Math.floor(Date.now() / 1000)
  const payload = Buffer.from(
    JSON.stringify({
      aud: 'authenticated',
      email: user.email,
      exp: expiresAt,
      role: 'authenticated',
      sub: user.id,
      auth_time: authenticatedAt,
      amr: [{ method: 'password', timestamp: authenticatedAt }],
    }),
  ).toString('base64url')
  return `${header}.${payload}.mock-signature`
}

export function createMockSupabase() {
  const createdAt = nowIso()
  const state = {
    ageBands: new Map(),
    deletionRequests: [],
    auditLogs: [],
    deletedUsers: new Set(),
    authUsers: new Map(
      [USER_A, USER_B, USER_C, USER_D].map((id) => [
        id,
        {
          id,
          email: EMAILS[id],
          password: MOCK_PASSWORD,
          displayName: `Pengguna ${id.slice(-1)}`,
          emailConfirmedAt: createdAt,
          createdAt,
        },
      ]),
    ),
    profiles: new Map(
      [USER_A, USER_B, USER_C, USER_D].map((id) => [
        id,
        { id, display_name: `Pengguna ${id.slice(-1)}`, age_years: null },
      ]),
    ),
    consentNotices: [
      {
        version: 'sirani-privacy-2026-12-draft',
        title: 'Kebijakan Privasi SIRANI (draft)',
        content_url: '/privacy',
        content_hash: null,
        effective_from: createdAt,
        active: true,
      },
    ],
    consentRecords: [],
    sessions: [
      {
        id: '00000000-0000-4000-9000-0000000000b1',
        user_id: USER_B,
        questionnaire_code: 'SIRANI',
        questionnaire_version: '1.0',
        ruleset_version: '0.0-pending',
        status: 'submitted',
        submitted_at: nowIso(),
        created_at: nowIso(),
        client_request_id: null,
      },
    ],
    answers: [],
    results: [],
    lastRpcPayload: null,
  }

  function tokenSubject(req) {
    const authorization = req.headers.authorization ?? ''
    if (!authorization.startsWith('Bearer ')) return null
    const parts = authorization.slice(7).split('.')
    if (parts.length !== 3) return null
    try {
      const payload = JSON.parse(Buffer.from(parts[1], 'base64url').toString())
      return typeof payload.sub === 'string' ? payload.sub : null
    } catch {
      return null
    }
  }

  function publicUser(user) {
    const now = nowIso()
    return {
      id: user.id,
      aud: 'authenticated',
      role: 'authenticated',
      email: user.email,
      email_confirmed_at: user.emailConfirmedAt,
      phone: '',
      confirmed_at: user.emailConfirmedAt,
      last_sign_in_at: now,
      app_metadata: { provider: 'email', providers: ['email'] },
      user_metadata: { display_name: user.displayName },
      identities: [
        {
          id: user.id,
          user_id: user.id,
          identity_data: {
            email: user.email,
            email_verified: true,
            phone_verified: false,
            sub: user.id,
          },
          provider: 'email',
          last_sign_in_at: now,
          created_at: user.createdAt,
          updated_at: now,
        },
      ],
      created_at: user.createdAt,
      updated_at: now,
    }
  }

  function sessionFor(user) {
    const expiresAt = Math.floor(Date.now() / 1000) + 3600
    return {
      access_token: tokenFor(user, expiresAt),
      token_type: 'bearer',
      expires_in: 3600,
      expires_at: expiresAt,
      refresh_token: `mock-refresh-${user.id}`,
      user: publicUser(user),
    }
  }

  function findUserByEmail(email) {
    const normalized = String(email ?? '').trim().toLowerCase()
    return [...state.authUsers.values()].find(
      (user) => user.email.toLowerCase() === normalized,
    )
  }

  function findUserByRefreshToken(token) {
    const prefix = 'mock-refresh-'
    if (typeof token !== 'string' || !token.startsWith(prefix)) return null
    return state.authUsers.get(token.slice(prefix.length)) ?? null
  }

  function json(res, status, body, headers = {}) {
    res.writeHead(status, { 'content-type': 'application/json', ...headers })
    res.end(body === undefined ? '' : JSON.stringify(body))
  }

  function acceptsObject(req) {
    return String(req.headers.accept ?? '').includes('application/vnd.pgrst.object+json')
  }

  function sendRows(req, res, rows, count) {
    const headers = {}
    if (count !== undefined) {
      headers['content-range'] =
        rows.length > 0 ? `0-${rows.length - 1}/${count}` : `*/${count}`
    }
    if (acceptsObject(req)) {
      if (rows.length === 1) return json(res, 200, rows[0], headers)
      return json(
        res,
        406,
        {
          code: 'PGRST116',
          details: 'The result contains 0 rows',
          hint: null,
          message: 'JSON object requested, multiple (or no) rows returned',
        },
        headers,
      )
    }
    return json(res, 200, rows, headers)
  }

  function eq(search, key) {
    const value = search.get(key)
    return value && value.startsWith('eq.') ? value.slice(3) : undefined
  }

  function inList(search, key) {
    const value = search.get(key)
    if (!value || !value.startsWith('in.(') || !value.endsWith(')')) return undefined
    return value.slice(4, -1).split(',')
  }

  function filterRows(rows, search, keys) {
    return rows.filter((row) =>
      keys.every((key) => {
        const values = inList(search, key)
        if (values) return values.includes(String(row[key]))
        const value = eq(search, key)
        return value === undefined || String(row[key]) === value
      }),
    )
  }

  function orderRows(search, rows) {
    const order = search.get('order')
    if (!order) return rows
    const copy = [...rows]
    for (const part of order.split(',')) {
      const [column, direction] = part.split('.')
      const factor = direction === 'desc' ? -1 : 1
      copy.sort((a, b) => {
        const left = a[column]
        const right = b[column]
        if (left === undefined) return right === undefined ? 0 : 1
        if (right === undefined) return -1
        return String(left).localeCompare(String(right)) * factor
      })
    }
    return copy
  }

  function paginateRows(search, rows) {
    const offset = Number(search.get('offset') ?? 0)
    const rawLimit = search.get('limit')
    const limit = rawLimit ? Number(rawLimit) : undefined
    return limit === undefined ? rows.slice(offset) : rows.slice(offset, offset + limit)
  }

  function columns(search, row) {
    const select = search.get('select')
    if (!select || select === '*') return row
    const picked = {}
    for (const name of select.split(',')) {
      if (name in row) picked[name] = row[name]
    }
    return picked
  }

  async function readBody(req) {
    const chunks = []
    for await (const chunk of req) chunks.push(chunk)
    if (chunks.length === 0) return undefined
    return JSON.parse(Buffer.concat(chunks).toString())
  }

  async function handleAuth(req, res, url) {
    const body = req.method === 'POST' ? await readBody(req) : undefined

    if (req.method === 'GET' && url.pathname === '/auth/v1/user') {
      const sub = tokenSubject(req)
      const user = sub ? state.authUsers.get(sub) : undefined
      if (!sub || !user || state.deletedUsers.has(sub)) {
        return json(res, 401, {
          code: 401,
          error_code: 'bad_jwt',
          msg: 'invalid JWT',
        })
      }
      return json(res, 200, publicUser(user))
    }

    if (req.method === 'POST' && url.pathname === '/auth/v1/token') {
      const grantType = url.searchParams.get('grant_type')

      if (grantType === 'password') {
        const user = findUserByEmail(body?.email)
        if (!user || user.password !== body?.password || state.deletedUsers.has(user.id)) {
          return json(res, 400, {
            code: 400,
            error_code: 'invalid_credentials',
            msg: 'Invalid login credentials',
          })
        }
        if (!user.emailConfirmedAt) {
          return json(res, 400, {
            code: 400,
            error_code: 'email_not_confirmed',
            msg: 'Email not confirmed',
          })
        }
        return json(res, 200, sessionFor(user))
      }

      if (grantType === 'refresh_token') {
        const user = findUserByRefreshToken(body?.refresh_token)
        if (!user || state.deletedUsers.has(user.id)) {
          return json(res, 400, {
            code: 400,
            error_code: 'refresh_token_not_found',
            msg: 'Invalid Refresh Token',
          })
        }
        return json(res, 200, sessionFor(user))
      }
    }

    if (req.method === 'POST' && url.pathname === '/auth/v1/signup') {
      const email = String(body?.email ?? '').trim().toLowerCase()
      const password = String(body?.password ?? '')
      if (findUserByEmail(email)) {
        return json(res, 400, {
          code: 400,
          error_code: 'user_already_exists',
          msg: 'User already registered',
        })
      }
      if (!email || password.length < 8) {
        return json(res, 400, {
          code: 400,
          error_code: 'weak_password',
          msg: 'Password should be at least 8 characters',
        })
      }

      const displayName = String(body?.data?.display_name ?? email.split('@')[0])
        .trim()
        .slice(0, 80)
      const user = {
        id: crypto.randomUUID(),
        email,
        password,
        displayName: displayName || email.split('@')[0],
        emailConfirmedAt: null,
        createdAt: nowIso(),
      }
      state.authUsers.set(user.id, user)
      state.profiles.set(user.id, {
        id: user.id,
        display_name: user.displayName,
        age_years: null,
      })
      // Mock mengaktifkan konfirmasi email agar alur form bisa diuji tanpa
      // mengirim email sungguhan. Unit test mencakup kedua kemungkinan respons.
      return json(res, 200, publicUser(user))
    }

    if (req.method === 'POST' && url.pathname === '/auth/v1/logout') {
      return json(res, 204, undefined)
    }

    const deleteMatch = url.pathname.match(/^\/auth\/v1\/admin\/users\/([^/]+)$/)
    if (req.method === 'DELETE' && deleteMatch) {
      const id = decodeURIComponent(deleteMatch[1])
      state.deletedUsers.add(id)
      state.authUsers.delete(id)
      state.profiles.delete(id)
      state.sessions = state.sessions.filter((session) => session.user_id !== id)
      state.consentRecords = state.consentRecords.filter(
        (record) => record.user_id !== id,
      )
      for (const request of state.deletionRequests) {
        if (request.user_id === id) request.user_id = null
      }
      return json(res, 200, {})
    }

    return json(res, 404, { message: 'mock auth route not found' })
  }

  async function handleRest(req, res, url) {
    const table = url.pathname.replace(/^\/rest\/v1\//, '')
    const search = url.searchParams
    const body = await readBody(req)

    if (table === 'user_roles' && req.method === 'GET') {
      const roles = Object.entries(ROLES).map(([user_id, role]) => ({ user_id, role }))
      const rows = filterRows(roles, search, ['user_id', 'role'])
      return sendRows(req, res, rows.map((row) => columns(search, row)))
    }

    if (table === 'admin_audit_logs' && req.method === 'POST') {
      state.auditLogs.push({ ...body, created_at: nowIso() })
      return json(res, 201, undefined)
    }

    if (table === 'consent_notices' && req.method === 'GET') {
      const rows = filterRows(state.consentNotices, search, ['version', 'active'])
      const ordered = orderRows(search, rows)
      const paged = paginateRows(search, ordered)
      return sendRows(
        req,
        res,
        paged.map((row) => columns(search, row)),
        rows.length,
      )
    }

    if (table === 'consent_records') {
      if (req.method === 'GET') {
        const rows = filterRows(state.consentRecords, search, [
          'user_id',
          'notice_version',
          'purpose',
          'status',
        ])
        const ordered = orderRows(search, rows)
        const paged = paginateRows(search, ordered)
        return sendRows(
          req,
          res,
          paged.map((row) => columns(search, row)),
          rows.length,
        )
      }
      if (req.method === 'POST') {
        const list = Array.isArray(body) ? body : [body]
        for (const row of list) {
          state.consentRecords.push({
            id: crypto.randomUUID(),
            user_id: row.user_id,
            notice_version: row.notice_version,
            status: row.status ?? 'granted',
            actor_type: row.actor_type ?? 'self',
            consent_method: row.consent_method ?? 'digital',
            evidence_ref: row.evidence_ref ?? null,
            age_band_at_consent: row.age_band_at_consent ?? null,
            purpose: row.purpose ?? 'health_data',
            decided_at: nowIso(),
            created_at: nowIso(),
          })
        }
        return json(res, 201, undefined)
      }
    }

    if (table === 'profile_age_bands') {
      if (req.method === 'GET') {
        const rows = filterRows(
          [...state.ageBands.values()],
          search,
          ['user_id'],
        )
        return sendRows(req, res, rows.map((row) => columns(search, row)))
      }
      if (req.method === 'POST') {
        state.ageBands.set(body.user_id, {
          user_id: body.user_id,
          age_band: body.age_band,
          declared_at: state.ageBands.get(body.user_id)?.declared_at ?? nowIso(),
          updated_at: nowIso(),
        })
        const row = state.ageBands.get(body.user_id)
        if (String(req.headers.prefer ?? '').includes('return=representation')) {
          return sendRows(req, res, [{ ...row }])
        }
        return json(res, 201, undefined)
      }
    }

    if (table === 'account_deletion_requests') {
      if (req.method === 'GET') {
        const rows = filterRows(state.deletionRequests, search, [
          'user_id',
          'status',
          'id',
        ]).sort((a, b) => b.requested_at.localeCompare(a.requested_at))
        return sendRows(
          req,
          res,
          rows.map((row) => columns(search, row)),
          rows.length,
        )
      }
      if (req.method === 'POST') {
        if (
          state.deletionRequests.some(
            (request) => request.user_id === body.user_id && request.status === 'pending',
          )
        ) {
          return json(res, 409, {
            code: '23505',
            details: 'duplicate key value violates unique constraint',
            hint: null,
            message: 'duplicate key value violates unique constraint',
          })
        }
        const request = {
          id: crypto.randomUUID(),
          user_id: body.user_id,
          status: 'pending',
          reason_code: body.reason_code ?? null,
          requested_at: nowIso(),
          reviewed_by: null,
          reviewed_at: null,
          completed_at: null,
          failure_code: null,
        }
        state.deletionRequests.push(request)
        if (String(req.headers.prefer ?? '').includes('return=representation')) {
          return sendRows(req, res, [{ ...request }])
        }
        return json(res, 201, undefined)
      }
      if (req.method === 'PATCH') {
        const id = eq(search, 'id')
        const status = eq(search, 'status')
        const updated = []
        for (const request of state.deletionRequests) {
          if (id !== undefined && request.id !== id) continue
          if (status !== undefined && request.status !== status) continue
          Object.assign(request, body)
          updated.push({ ...request })
        }
        if (String(req.headers.prefer ?? '').includes('return=representation')) {
          return sendRows(req, res, updated)
        }
        return json(res, 204, undefined)
      }
    }

    if (table === 'screening_sessions' && req.method === 'GET') {
      const rows = filterRows(state.sessions, search, [
        'id',
        'user_id',
        'status',
        'client_request_id',
      ])
      const ordered = orderRows(search, rows)
      const paged = paginateRows(search, ordered)
      return sendRows(
        req,
        res,
        paged.map((row) => columns(search, row)),
        rows.length,
      )
    }

    if (
      req.method === 'POST' &&
      url.pathname === '/rest/v1/rpc/submit_screening'
    ) {
      if (body?.p_client_request_id === FAIL_CLIENT_REQUEST_ID) {
        return json(res, 500, {
          code: 500,
          message: 'kegagalan database (suntikan uji)',
        })
      }
      const existing = state.sessions.find(
        (session) =>
          session.user_id === body?.p_user_id &&
          session.client_request_id === body?.p_client_request_id,
      )
      if (existing) return json(res, 200, existing.id)

      const sessionId = crypto.randomUUID()
      state.sessions.push({
        id: sessionId,
        user_id: body?.p_user_id,
        questionnaire_code: 'SIRANI',
        questionnaire_version: body?.p_questionnaire_version ?? '1.0',
        ruleset_version: body?.p_ruleset_version ?? '0.0-pending',
        status: 'submitted',
        submitted_at: nowIso(),
        created_at: nowIso(),
        client_request_id: body?.p_client_request_id ?? null,
      })
      for (const row of body?.p_answers ?? []) {
        state.answers.push({
          id: crypto.randomUUID(),
          session_id: sessionId,
          question_number: row?.question_number,
          sub_field: row?.sub_field ?? '',
          answer_code: row?.answer_code ?? null,
          answer_text: row?.answer_text ?? null,
          numeric_value: row?.numeric_value ?? null,
          unit: row?.unit ?? null,
        })
      }
      return json(res, 201, sessionId)
    }

    if (
      req.method === 'POST' &&
      url.pathname === '/rest/v1/rpc/submit_screening_with_result'
    ) {
      state.lastRpcPayload = body
      if (body?.p_client_request_id === FAIL_CLIENT_REQUEST_ID) {
        return json(res, 500, {
          code: 500,
          message: 'kegagalan database (suntikan uji)',
        })
      }
      const existing = state.sessions.find(
        (session) =>
          session.user_id === body?.p_user_id &&
          session.client_request_id === body?.p_client_request_id,
      )
      if (existing) return json(res, 200, existing.id)

      const sessionId = crypto.randomUUID()
      state.sessions.push({
        id: sessionId,
        user_id: body?.p_user_id,
        questionnaire_code: 'SIRANI',
        questionnaire_version: body?.p_questionnaire_version ?? '1.0',
        ruleset_version: body?.p_ruleset_version ?? '0.0-pending',
        status: 'submitted',
        submitted_at: nowIso(),
        created_at: nowIso(),
        client_request_id: body?.p_client_request_id ?? null,
      })

      const rows = Array.isArray(body?.p_answers?.rows)
        ? body.p_answers.rows
        : []
      for (const row of rows) {
        state.answers.push({
          id: crypto.randomUUID(),
          session_id: sessionId,
          question_number: row?.question_number,
          sub_field: row?.sub_field ?? '',
          answer_code: row?.answer_code ?? null,
          answer_text: row?.answer_text ?? null,
          numeric_value: row?.numeric_value ?? null,
          unit: row?.unit ?? null,
        })
      }

      state.results.push({
        id: crypto.randomUUID(),
        session_id: sessionId,
        engine_version: body?.p_engine_version ?? null,
        ruleset_version: body?.p_ruleset_version ?? null,
        contract_version: body?.p_contract_version ?? null,
        result: body?.p_result ?? null,
        created_at: nowIso(),
      })
      return json(res, 201, sessionId)
    }

    if (table === 'profiles' && req.method === 'GET') {
      const ids = inList(search, 'id')
      const rows = [...state.profiles.values()].filter(
        (profile) => !ids || ids.includes(profile.id),
      )
      return sendRows(req, res, rows.map((row) => columns(search, row)))
    }

    if (table === 'screening_answers' && req.method === 'GET') {
      const sessionId = eq(search, 'session_id')
      const rows = state.answers
        .filter((answer) => answer.session_id === sessionId)
        .sort(
          (a, b) =>
            a.question_number - b.question_number ||
            String(a.sub_field).localeCompare(String(b.sub_field)),
        )
      return sendRows(req, res, rows)
    }

    if (table === 'screening_results' && req.method === 'GET') {
      const rows = filterRows(state.results, search, ['session_id', 'id'])
      return sendRows(
        req,
        res,
        rows.map((row) => columns(search, row)),
        rows.length,
      )
    }

    return json(res, 404, { message: `mock rest route not implemented: ${table}` })
  }

  const server = createServer(async (req, res) => {
    const url = new URL(req.url ?? '/', 'http://127.0.0.1')
    const origin = req.headers.origin
    if (origin && ALLOWED_ORIGINS.has(origin)) {
      res.setHeader('access-control-allow-origin', origin)
      res.setHeader('vary', 'Origin')
    }
    res.setHeader(
      'access-control-allow-headers',
      'accept, authorization, apikey, content-type, x-client-info, x-supabase-api-version',
    )
    res.setHeader(
      'access-control-allow-methods',
      'GET, POST, PATCH, DELETE, OPTIONS',
    )
    res.setHeader('access-control-expose-headers', 'content-range')

    if (req.method === 'OPTIONS') {
      res.writeHead(204)
      res.end()
      return
    }

    try {
      if (url.pathname.startsWith('/auth/v1/')) return await handleAuth(req, res, url)
      if (url.pathname.startsWith('/rest/v1/')) return await handleRest(req, res, url)
      return json(res, 404, { message: 'mock route not found' })
    } catch (error) {
      return json(res, 500, { message: error instanceof Error ? error.message : 'mock error' })
    }
  })

  return {
    state,
    listen(port = 0) {
      return new Promise((resolve, reject) => {
        server.once('error', reject)
        server.listen(port, '127.0.0.1', () => {
          const address = server.address()
          const actualPort = typeof address === 'object' && address ? address.port : port
          resolve(`http://127.0.0.1:${actualPort}`)
        })
      })
    },
    close() {
      return new Promise((resolve) => server.close(() => resolve()))
    },
  }
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const mock = createMockSupabase()
  const url = await mock.listen(Number(process.env.MOCK_SUPABASE_PORT ?? 54321))
  console.log(`mock Supabase: ${url}`)
}
