import type { PagesFunction } from '@cloudflare/workers-types'
import { AUDIT_ACTIONS } from '../_lib/audit'
import { HttpError } from '../_lib/authorize'
import {
  DELETION_ACTIONS,
  executeDeletionPlan,
  makeSupabaseDeletionDeps,
  planDeletionAction,
  type DeletionAction,
  type DeletionRequestRow,
} from '../_lib/deletion'
import { json, withSuperAdminAudit } from '../_lib/guard'
import type { Env } from '../_lib/types'
import { readJsonObject } from '../../account/_lib/validation'

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

function parseAction(value: unknown): DeletionAction {
  if (
    typeof value === 'string' &&
    (DELETION_ACTIONS as readonly string[]).includes(value)
  ) {
    return value as DeletionAction
  }
  throw new HttpError(400, 'action harus approve, reject, atau reconcile')
}

// POST /api/admin/deletion-requests/:id
// Body: { "action": "approve" | "reject" | "reconcile" }
// Hanya super_admin; audit ditulis sebelum operasi (fail closed).
export const onRequestPost: PagesFunction<Env> = async (context) => {
  const id = context.params.id
  if (typeof id !== 'string' || !UUID_PATTERN.test(id)) {
    return json({ error: 'ID permintaan tidak valid' }, 400)
  }

  try {
    const body = await readJsonObject(context.request)
    const action = parseAction(body.action)

    return await withSuperAdminAudit(
      context.request,
      context.env,
      {
        action: AUDIT_ACTIONS.reviewDeletionRequest,
        resourceType: 'account_deletion_request',
        resourceId: id,
        metadata: { status: action },
      },
      async ({ client, userId }) => {
        const deps = makeSupabaseDeletionDeps(client)
        const request = await deps.loadRequest(id)
        if (!request) throw new HttpError(404, 'Permintaan tidak ditemukan')

        const plan = planDeletionAction(request, userId, action)
        if (plan.kind === 'forbidden') throw new HttpError(403, plan.message)
        if (plan.kind === 'conflict') throw new HttpError(409, plan.message)

        try {
          const result = await executeDeletionPlan(
            request as DeletionRequestRow,
            userId,
            action,
            deps,
          )
          return json(
            {
              request: {
                id,
                status: result.status,
                reconcile_required: result.reconcileRequired ?? false,
              },
            },
            result.reconcileRequired ? 202 : 200,
          )
        } catch (error) {
          if (error instanceof Error) {
            if (error.message === 'Status permintaan berubah; muat ulang') {
              throw new HttpError(409, error.message)
            }
            if (error.message === 'Gagal menghapus akun') {
              throw new HttpError(502, error.message)
            }
          }
          throw new HttpError(500, 'Gagal memproses permintaan')
        }
      },
    )
  } catch (error) {
    if (error instanceof HttpError) {
      return json({ error: error.message }, error.status)
    }
    return json({ error: 'Permintaan gagal diproses' }, 500)
  }
}
