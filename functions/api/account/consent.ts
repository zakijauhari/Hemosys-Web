import type { PagesFunction } from '@cloudflare/workers-types'
import { clientIp, enforceRateLimit } from '../_lib/rate-limit'
import { HttpError } from '../admin/_lib/authorize'
import { errorResponse, json } from '../admin/_lib/guard'
import type { Env } from '../admin/_lib/types'
import { requireUser } from './_lib/auth'
import {
  getActiveNotice,
  getConsentOverview,
  getOwnAgeBand,
} from './_lib/consent'
import { readJsonObject } from './_lib/validation'

const CONSENT_BODY_KEYS = new Set(['notice_version', 'service', 'health_data'])

export interface ConsentHandlerDeps {
  requireUser?: typeof requireUser
}

export function createConsentHandlers(deps: ConsentHandlerDeps = {}) {
  const requireUserFn = deps.requireUser ?? requireUser

  // GET /api/account/consent — status persetujuan milik sendiri.
  const onRequestGet: PagesFunction<Env> = async (context) => {
    try {
      await enforceRateLimit(context.env, 'auth', clientIp(context.request))
      const { client, userId } = await requireUserFn(
        context.request,
        context.env,
      )
      return json(await getConsentOverview(client, userId))
    } catch (error) {
      return errorResponse(error)
    }
  }

  // POST /api/account/consent — catat persetujuan layanan + data kesehatan.
  // Aktor, metode, status, dan user selalu ditentukan server; body tidak boleh
  // mengklaim persetujuan wali atau mengubah tujuan.
  const onRequestPost: PagesFunction<Env> = async (context) => {
    try {
      await enforceRateLimit(context.env, 'auth', clientIp(context.request))
      const { client, userId } = await requireUserFn(
        context.request,
        context.env,
      )
      await enforceRateLimit(context.env, 'consent', userId)

      const body = await readJsonObject(context.request)

      for (const key of Object.keys(body)) {
        if (!CONSENT_BODY_KEYS.has(key)) {
          throw new HttpError(400, 'Field tidak dikenal dalam payload')
        }
      }

      if (body.service !== true || body.health_data !== true) {
        throw new HttpError(
          400,
          'Persetujuan penggunaan layanan dan pemrosesan data kesehatan wajib diberikan',
        )
      }
      if (typeof body.notice_version !== 'string') {
        throw new HttpError(400, 'Versi notis privasi tidak valid')
      }

      const notice = await getActiveNotice(client)
      if (!notice) {
        throw new HttpError(409, 'Notis privasi belum tersedia')
      }
      if (body.notice_version !== notice.version) {
        throw new HttpError(409, 'Versi notis privasi sudah berubah; muat ulang')
      }

      const ageBand = await getOwnAgeBand(client, userId)
      if (!ageBand) {
        throw new HttpError(400, 'Lengkapi kelompok usia sebelum memberi persetujuan')
      }

      const rows = [
        {
          user_id: userId,
          notice_version: notice.version,
          status: 'granted',
          actor_type: 'self',
          consent_method: 'digital',
          purpose: 'service',
          age_band_at_consent: ageBand,
        },
        {
          user_id: userId,
          notice_version: notice.version,
          status: 'granted',
          actor_type: 'self',
          consent_method: 'digital',
          purpose: 'health_data',
          age_band_at_consent: ageBand,
        },
      ]

      const { error } = await client.from('consent_records').insert(rows)
      if (error) throw new HttpError(500, 'Gagal menyimpan persetujuan')

      return json(await getConsentOverview(client, userId))
    } catch (error) {
      return errorResponse(error)
    }
  }

  return { onRequestGet, onRequestPost }
}

export const { onRequestGet, onRequestPost } = createConsentHandlers()