import type { SupabaseClient } from '@supabase/supabase-js'

export const DELETION_ACTIONS = ['approve', 'reject', 'reconcile'] as const
export type DeletionAction = (typeof DELETION_ACTIONS)[number]

export const DELETION_STATUSES = [
  'pending',
  'approved',
  'rejected',
  'cancelled',
  'completed',
  'failed',
] as const
export type DeletionStatus = (typeof DELETION_STATUSES)[number]

export interface DeletionRequestRow {
  id: string
  user_id: string | null
  status: DeletionStatus
}

export type DeletionPlan =
  | { kind: 'noop' }
  | { kind: 'complete' }
  | { kind: 'reject' }
  | { kind: 'delete'; userId: string; markApproved: boolean }
  | { kind: 'forbidden'; message: string }
  | { kind: 'conflict'; message: string }

// Transisi status murni agar mudah diuji. Endpoint hanya menjalankan plan.
// Idempotent: approve pada status completed = noop; status approved/failed
// boleh dicoba ulang (rekonsiliasi bila Auth sudah terhapus).
export function planDeletionAction(
  request: DeletionRequestRow,
  adminUserId: string,
  action: DeletionAction,
): DeletionPlan {
  if (adminUserId === request.user_id) {
    return { kind: 'forbidden', message: 'Tidak boleh meninjau permintaan sendiri' }
  }

  if (action === 'reject') {
    if (request.status === 'pending') return { kind: 'reject' }
    if (request.status === 'rejected') return { kind: 'noop' }
    return { kind: 'conflict', message: 'Permintaan tidak dapat ditolak pada status ini' }
  }

  if (action === 'reconcile') {
    if (request.status === 'pending') {
      return { kind: 'conflict', message: 'Permintaan belum disetujui' }
    }
    if (request.status === 'completed') return { kind: 'noop' }
    if (request.status === 'rejected' || request.status === 'cancelled') {
      return { kind: 'conflict', message: 'Permintaan sudah ditutup' }
    }
    if (request.user_id === null) return { kind: 'complete' }
    return { kind: 'delete', userId: request.user_id, markApproved: false }
  }

  // approve
  if (request.status === 'completed') return { kind: 'noop' }
  if (request.status === 'rejected' || request.status === 'cancelled') {
    return { kind: 'conflict', message: 'Permintaan sudah ditutup' }
  }
  if (request.user_id === null) return { kind: 'complete' }
  return {
    kind: 'delete',
    userId: request.user_id,
    markApproved: request.status === 'pending',
  }
}

// Auth Admin API mengembalikan 404 / "user not found" bila akun sudah terhapus
// (mis. percobaan sebelumnya berhasil tetapi update status gagal).
export function isAuthUserMissing(
  error: { status?: number; code?: string; message?: string } | null,
): boolean {
  if (!error) return false
  if (error.status === 404) return true
  if (error.code === 'user_not_found') return true
  return /user\s+not\s+found|not\s+found/i.test(error.message ?? '')
}

export interface DeletionActionResult {
  status: DeletionStatus
  completedAt?: string | null
  failureCode?: string | null
  reconcileRequired?: boolean
}

export interface DeletionExecutionDeps {
  loadRequest: (id: string) => Promise<DeletionRequestRow | null>
  updateRequest: (
    id: string,
    patch: Record<string, unknown>,
    fromStatus?: DeletionStatus,
  ) => Promise<DeletionRequestRow | null>
  deleteAuthUser: (userId: string) => Promise<{
    error: { status?: number; code?: string; message?: string } | null
  }>
}

// Eksekusi idempotent: deleteUser pada akun yang sudah hilang dianggap sukses.
// Bila Auth sukses tetapi update status gagal, kembalikan reconcileRequired
// agar super_admin dapat memanggil action "reconcile" (tanpa cron).
export async function executeDeletionPlan(
  request: DeletionRequestRow,
  adminUserId: string,
  action: DeletionAction,
  deps: DeletionExecutionDeps,
  now: () => string = () => new Date().toISOString(),
): Promise<DeletionActionResult> {
  const plan = planDeletionAction(request, adminUserId, action)
  if (plan.kind === 'forbidden') throw new Error(plan.message)
  if (plan.kind === 'conflict') throw new Error(plan.message)
  if (plan.kind === 'noop') return { status: request.status }
  if (plan.kind === 'reject') {
    const updated = await deps.updateRequest(
      request.id,
      { status: 'rejected', reviewed_by: adminUserId, reviewed_at: now() },
      'pending',
    )
    if (!updated) throw new Error('Status permintaan berubah; muat ulang')
    return { status: 'rejected' }
  }

  if (plan.kind === 'complete') {
    const updated = await deps.updateRequest(request.id, {
      status: 'completed',
      completed_at: now(),
      failure_code: null,
    })
    if (!updated) throw new Error('Gagal memperbarui status permintaan')
    return { status: 'completed' }
  }

  if (plan.markApproved) {
    const approved = await deps.updateRequest(
      request.id,
      { status: 'approved', reviewed_by: adminUserId, reviewed_at: now() },
      'pending',
    )
    if (!approved) throw new Error('Status permintaan berubah; muat ulang')
  }

  const { error } = await deps.deleteAuthUser(plan.userId)
  if (error && !isAuthUserMissing(error)) {
    await deps.updateRequest(request.id, {
      status: 'failed',
      failure_code: 'auth_admin_delete_failed',
    })
    throw new Error('Gagal menghapus akun')
  }

  const completed = await deps.updateRequest(request.id, {
    status: 'completed',
    completed_at: now(),
    failure_code: null,
  })
  if (!completed) {
    return { status: 'approved', reconcileRequired: true }
  }
  return { status: 'completed' }
}

export function makeSupabaseDeletionDeps(
  client: SupabaseClient,
): DeletionExecutionDeps {
  return {
    async loadRequest(id) {
      const { data, error } = await client
        .from('account_deletion_requests')
        .select('id, user_id, status')
        .eq('id', id)
        .maybeSingle()
      if (error) throw new Error('Gagal membaca permintaan')
      return (data as DeletionRequestRow | null) ?? null
    },
    async updateRequest(id, patch, fromStatus) {
      let query = client
        .from('account_deletion_requests')
        .update(patch)
        .eq('id', id)
      if (fromStatus) query = query.eq('status', fromStatus)
      const { data, error } = await query
        .select('id, user_id, status')
        .maybeSingle()
      if (error) throw new Error('Gagal memperbarui permintaan')
      return (data as DeletionRequestRow | null) ?? null
    },
    async deleteAuthUser(userId) {
      const { error } = await client.auth.admin.deleteUser(userId)
      return { error: error ?? null }
    },
  }
}
