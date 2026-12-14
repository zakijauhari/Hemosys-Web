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

function nowIso() {
  return new Date().toISOString()
}

export function createMockSupabase() {
  const state = {
    ageBands: new Map(),
    deletionRequests: [],
    auditLogs: [],
    deletedUsers: new Set(),
    profiles: new Map(
      [USER_A, USER_B, USER_C, USER_D].map((id) => [
        id,
        { id, display_name: `Pengguna ${id.slice(-1)}`, age_years: null },
      ]),
    ),
    sessions: [
      {
        id: '00000000-0000-4000-9000-0000000000b1',
        user_id: USER_B,
        status: 'submitted',
        submitted_at: nowIso(),
        created_at: nowIso(),
      },
    ],
    answers: [],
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
    if (req.method === 'GET' && url.pathname === '/auth/v1/user') {
      const sub = tokenSubject(req)
      if (!sub || !EMAILS[sub] || state.deletedUsers.has(sub)) {
        return json(res, 401, { code: 401, msg: 'invalid JWT' })
      }
      return json(res, 200, {
        id: sub,
        aud: 'authenticated',
        role: 'authenticated',
        email: EMAILS[sub],
      })
    }

    const deleteMatch = url.pathname.match(/^\/auth\/v1\/admin\/users\/([^/]+)$/)
    if (req.method === 'DELETE' && deleteMatch) {
      const id = decodeURIComponent(deleteMatch[1])
      state.deletedUsers.add(id)
      state.profiles.delete(id)
      state.sessions = state.sessions.filter((session) => session.user_id !== id)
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
      const rows = filterRows(state.sessions, search, ['id', 'user_id', 'status'])
      return sendRows(
        req,
        res,
        rows.map((row) => columns(search, row)),
        rows.length,
      )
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
      const rows = state.answers.filter((answer) => answer.session_id === sessionId)
      return sendRows(req, res, rows)
    }

    if (table === 'screening_results' && req.method === 'GET') {
      return sendRows(req, res, [])
    }

    return json(res, 404, { message: `mock rest route not implemented: ${table}` })
  }

  const server = createServer(async (req, res) => {
    const url = new URL(req.url ?? '/', 'http://127.0.0.1')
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
