import type { PagesFunction } from '@cloudflare/workers-types'
import { AUDIT_ACTIONS } from '../_lib/audit'
import { HttpError } from '../_lib/authorize'
import { DELETION_STATUSES } from '../_lib/deletion'
import { json, withSuperAdminAudit } from '../_lib/guard'
import type { Env } from '../_lib/types'

function toPositiveInt(value: string | null, fallback: number): number {
  const parsed = Number(value)
  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback
}

// GET /api/admin/deletion-requests?status=pending&page=1&page_size=20
// Hanya super_admin; audit ditulis sebelum data dibaca.
export const onRequestGet: PagesFunction<Env> = async (context) => {
  const url = new URL(context.request.url)
  const page = toPositiveInt(url.searchParams.get('page'), 1)
  const pageSize = Math.min(toPositiveInt(url.searchParams.get('page_size'), 20), 50)
  const statusParam = url.searchParams.get('status')
  const status =
    statusParam && (DELETION_STATUSES as readonly string[]).includes(statusParam)
      ? statusParam
      : null

  const metadata: Record<string, unknown> = { page, page_size: pageSize }
  if (status) metadata.status = status

  return withSuperAdminAudit(
    context.request,
    context.env,
    {
      action: AUDIT_ACTIONS.viewDeletionRequests,
      resourceType: 'account_deletion_request',
      metadata,
    },
    async ({ client }) => {
      const from = (page - 1) * pageSize
      let query = client
        .from('account_deletion_requests')
        .select(
          'id, user_id, status, reason_code, requested_at, reviewed_by, reviewed_at, completed_at, failure_code',
          { count: 'exact' },
        )
        .order('requested_at', { ascending: false })
        .range(from, from + pageSize - 1)
      if (status) query = query.eq('status', status)

      const { data, count, error } = await query
      if (error) throw new HttpError(500, 'Gagal membaca daftar permintaan')

      return json({
        items: data ?? [],
        pagination: { page, page_size: pageSize, total: count ?? 0 },
      })
    },
  )
}
