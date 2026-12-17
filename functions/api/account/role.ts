import type { PagesFunction } from '@cloudflare/workers-types'
import { clientIp, enforceRateLimit } from '../_lib/rate-limit'
import { errorResponse, json } from '../admin/_lib/guard'
import type { Env } from '../admin/_lib/types'
import { requireUser } from './_lib/auth'

// GET /api/account/role — role pengguna yang terautentikasi, dari `user_roles`
// (sumber tepercaya server), bukan metadata/body. Fail-closed: tanpa role
// admin/super_admin, kembalikan null (diperlakukan sebagai siswi).
export const onRequestGet: PagesFunction<Env> = async (context) => {
  try {
    await enforceRateLimit(context.env, 'auth', clientIp(context.request))
    const { client, userId } = await requireUser(context.request, context.env)

    const { data, error } = await client
      .from('user_roles')
      .select('role')
      .eq('user_id', userId)
      .in('role', ['admin', 'super_admin'])
      .limit(1)
    if (error) throw new Error('role lookup failed')

    const role = data?.[0]?.role
    return json({
      role: role === 'admin' || role === 'super_admin' ? role : null,
    })
  } catch (error) {
    return errorResponse(error)
  }
}
