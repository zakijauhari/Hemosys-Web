import { describe, expect, it } from 'vitest'
import {
  executeDeletionPlan,
  isAuthUserMissing,
  planDeletionAction,
  type DeletionExecutionDeps,
  type DeletionRequestRow,
  type DeletionStatus,
} from '../../functions/api/admin/_lib/deletion'

function row(
  status: DeletionStatus,
  userId: string | null = 'user-a',
): DeletionRequestRow {
  return { id: 'req-1', user_id: userId, status }
}

const ADMIN = 'super-admin'

describe('planDeletionAction', () => {
  it('approve pending => delete + tandai approved', () => {
    expect(planDeletionAction(row('pending'), ADMIN, 'approve')).toEqual({
      kind: 'delete',
      userId: 'user-a',
      markApproved: true,
    })
  })

  it('approve completed => noop (idempotent)', () => {
    expect(planDeletionAction(row('completed'), ADMIN, 'approve')).toEqual({
      kind: 'noop',
    })
  })

  it('menolak meninjau permintaan sendiri', () => {
    expect(planDeletionAction(row('pending'), 'user-a', 'approve')).toMatchObject({
      kind: 'forbidden',
    })
  })

  it('approve status rejected/cancelled => konflik', () => {
    expect(planDeletionAction(row('rejected'), ADMIN, 'approve')).toMatchObject({
      kind: 'conflict',
    })
    expect(planDeletionAction(row('cancelled'), ADMIN, 'approve')).toMatchObject({
      kind: 'conflict',
    })
  })

  it('approve dengan user_id null => complete (akun sudah terhapus)', () => {
    expect(planDeletionAction(row('approved', null), ADMIN, 'approve')).toEqual({
      kind: 'complete',
    })
  })

  it('approve status failed => coba hapus ulang', () => {
    expect(planDeletionAction(row('failed'), ADMIN, 'approve')).toEqual({
      kind: 'delete',
      userId: 'user-a',
      markApproved: false,
    })
  })

  it('reject hanya dari pending; reject berulang = noop', () => {
    expect(planDeletionAction(row('pending'), ADMIN, 'reject')).toEqual({
      kind: 'reject',
    })
    expect(planDeletionAction(row('rejected'), ADMIN, 'reject')).toEqual({
      kind: 'noop',
    })
    expect(planDeletionAction(row('completed'), ADMIN, 'reject')).toMatchObject({
      kind: 'conflict',
    })
  })

  it('reconcile: pending ditolak, completed noop, user null complete', () => {
    expect(planDeletionAction(row('pending'), ADMIN, 'reconcile')).toMatchObject({
      kind: 'conflict',
    })
    expect(planDeletionAction(row('completed'), ADMIN, 'reconcile')).toEqual({
      kind: 'noop',
    })
    expect(planDeletionAction(row('approved', null), ADMIN, 'reconcile')).toEqual({
      kind: 'complete',
    })
    expect(planDeletionAction(row('approved'), ADMIN, 'reconcile')).toEqual({
      kind: 'delete',
      userId: 'user-a',
      markApproved: false,
    })
  })
})

describe('isAuthUserMissing', () => {
  it('menganggap 404 / user_not_found / pesan not found sebagai sudah terhapus', () => {
    expect(isAuthUserMissing({ status: 404 })).toBe(true)
    expect(isAuthUserMissing({ code: 'user_not_found' })).toBe(true)
    expect(isAuthUserMissing({ message: 'User not found' })).toBe(true)
  })

  it('error lain bukan missing', () => {
    expect(isAuthUserMissing(null)).toBe(false)
    expect(isAuthUserMissing({ status: 500, message: 'boom' })).toBe(false)
  })
})

describe('executeDeletionPlan', () => {
  function makeDeps(options: {
    deleteError?: { status?: number; message?: string } | null
    failCompletedUpdate?: boolean
    casFails?: boolean
  }): {
    deps: DeletionExecutionDeps
    updates: { patch: Record<string, unknown>; fromStatus?: DeletionStatus }[]
  } {
    const updates: { patch: Record<string, unknown>; fromStatus?: DeletionStatus }[] = []
    const deps: DeletionExecutionDeps = {
      loadRequest: async () => row('pending'),
      updateRequest: async (_id, patch, fromStatus) => {
        updates.push({ patch, fromStatus })
        if (options.casFails && fromStatus) return null
        if (options.failCompletedUpdate && patch.status === 'completed') return null
        return row((patch.status as DeletionStatus) ?? 'pending')
      },
      deleteAuthUser: async () => ({ error: options.deleteError ?? null }),
    }
    return { deps, updates }
  }

  it('approve: audit sudah ditangani guard; alur update approved -> hapus Auth -> completed', async () => {
    const { deps, updates } = makeDeps({ deleteError: null })
    const result = await executeDeletionPlan(row('pending'), ADMIN, 'approve', deps, () =>
      '2026-01-01T00:00:00.000Z',
    )

    expect(result).toEqual({ status: 'completed' })
    expect(updates.map((u) => u.patch.status)).toEqual(['approved', 'completed'])
    expect(updates[0]?.fromStatus).toBe('pending')
  })

  it('idempotent: akun sudah tidak ada => tetap completed', async () => {
    const { deps, updates } = makeDeps({ deleteError: { status: 404 } })
    const result = await executeDeletionPlan(row('pending'), ADMIN, 'approve', deps)

    expect(result).toEqual({ status: 'completed' })
    expect(updates.map((u) => u.patch.status)).toEqual(['approved', 'completed'])
  })

  it('Auth gagal => status failed + error 502', async () => {
    const { deps, updates } = makeDeps({
      deleteError: { status: 500, message: 'boom' },
    })

    await expect(
      executeDeletionPlan(row('pending'), ADMIN, 'approve', deps),
    ).rejects.toThrow('Gagal menghapus akun')
    expect(updates.at(-1)?.patch).toMatchObject({
      status: 'failed',
      failure_code: 'auth_admin_delete_failed',
    })
  })

  it('Auth sukses tetapi update completed gagal => reconcile_required', async () => {
    const { deps } = makeDeps({ failCompletedUpdate: true })
    const result = await executeDeletionPlan(row('pending'), ADMIN, 'approve', deps)

    expect(result).toEqual({ status: 'approved', reconcileRequired: true })
  })

  it('reconcile idempotent: akun sudah hilang => completed', async () => {
    const { deps } = makeDeps({ deleteError: { status: 404 } })
    const result = await executeDeletionPlan(
      row('approved'),
      ADMIN,
      'reconcile',
      deps,
    )

    expect(result).toEqual({ status: 'completed' })
  })

  it('CAS gagal saat approve => error (bukan lanjut hapus)', async () => {
    const { deps } = makeDeps({ casFails: true })
    await expect(
      executeDeletionPlan(row('pending'), ADMIN, 'approve', deps),
    ).rejects.toThrow(/berubah/)
  })
})
