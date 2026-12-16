import type { PagesFunction } from '@cloudflare/workers-types'
import { clientIp, enforceRateLimit } from '../_lib/rate-limit'
import { AUDIT_ACTIONS, writeAudit } from '../admin/_lib/audit'
import { HttpError } from '../admin/_lib/authorize'
import { errorResponse, json } from '../admin/_lib/guard'
import type { Env } from '../admin/_lib/types'
import { assertFreshAuthentication, bearerToken, requireUser } from './_lib/auth'
import {
  DELETION_CONFIRMATION,
  parseReasonCode,
  readJsonObject,
} from './_lib/validation'

const REQUEST_COLUMNS =
  'id, status, reason_code, requested_at, reviewed_at, completed_at, failure_code'

// GET /api/account/deletion-request — status permintaan milik sendiri.
export const onRequestGet: PagesFunction<Env> = async (context) => {
  try {
    await enforceRateLimit(context.env, 'auth', clientIp(context.request))
    const { client, userId } = await requireUser(context.request, context.env)
    const { data, error } = await client
      .from('account_deletion_requests')
      .select(REQUEST_COLUMNS)
      .eq('user_id', userId)
      .order('requested_at', { ascending: false })
      .limit(20)
    if (error) throw new HttpError(500, 'Gagal membaca permintaan')
    return json({ items: data ?? [] })
  } catch (error) {
    return errorResponse(error)
  }
}

// POST /api/account/deletion-request
// Butuh reautentikasi segar (auth_time/amr) + frasa konfirmasi.
export const onRequestPost: PagesFunction<Env> = async (context) => {
  try {
    await enforceRateLimit(context.env, 'auth', clientIp(context.request))
    const token = bearerToken(context.request)
    const { client, userId } = await requireUser(context.request, context.env)
    await enforceRateLimit(context.env, 'deletion', userId)
    assertFreshAuthentication(token)

    const body = await readJsonObject(context.request)
    if (body.confirmation !== DELETION_CONFIRMATION) {
      throw new HttpError(400, `Frasa konfirmasi harus "${DELETION_CONFIRMATION}"`)
    }
    const reasonCode = parseReasonCode(body.reason_code)

    // Audit sebelum operasi; gagal audit = operasi batal (fail closed).
    await writeAudit(client, {
      adminUserId: userId,
      action: AUDIT_ACTIONS.deleteAccount,
      resourceType: 'account_deletion_request',
      metadata: { status: 'requested', reason: reasonCode },
    })

    const { data, error } = await client
      .from('account_deletion_requests')
      .insert({ user_id: userId, reason_code: reasonCode })
      .select(REQUEST_COLUMNS)
      .single()
    if (error) {
      if (error.code === '23505') {
        throw new HttpError(409, 'Masih ada permintaan yang menunggu diproses')
      }
      throw new HttpError(500, 'Gagal membuat permintaan')
    }

    return json({ request: data }, 202)
  } catch (error) {
    return errorResponse(error)
  }
}

// DELETE /api/account/deletion-request — batalkan permintaan yang masih pending.
export const onRequestDelete: PagesFunction<Env> = async (context) => {
  try {
    await enforceRateLimit(context.env, 'auth', clientIp(context.request))
    const { client, userId } = await requireUser(context.request, context.env)
    await enforceRateLimit(context.env, 'deletion', userId)

    const pending = await client
      .from('account_deletion_requests')
      .select('id')
      .eq('user_id', userId)
      .eq('status', 'pending')
      .maybeSingle()
    if (pending.error) throw new HttpError(500, 'Gagal membaca permintaan')
    if (!pending.data) throw new HttpError(404, 'Tidak ada permintaan yang menunggu')

    await writeAudit(client, {
      adminUserId: userId,
      action: AUDIT_ACTIONS.deleteAccount,
      resourceType: 'account_deletion_request',
      resourceId: pending.data.id,
      metadata: { status: 'cancelled' },
    })

    const { data, error } = await client
      .from('account_deletion_requests')
      .update({ status: 'cancelled' })
      .eq('id', pending.data.id)
      .eq('status', 'pending')
      .select(REQUEST_COLUMNS)
      .maybeSingle()
    if (error) throw new HttpError(500, 'Gagal membatalkan permintaan')
    if (!data) throw new HttpError(409, 'Status permintaan berubah; muat ulang')

    return json({ request: data })
  } catch (error) {
    return errorResponse(error)
  }
}
