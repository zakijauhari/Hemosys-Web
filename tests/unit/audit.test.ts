import { describe, expect, it } from 'vitest'
import type { SupabaseClient } from '@supabase/supabase-js'
import {
  sanitizeAuditMetadata,
  writeAudit,
} from '../../functions/api/admin/_lib/audit'

function fakeClient(
  insertResult: { error: { message: string } | null },
  capture?: (row: Record<string, unknown>) => void,
): SupabaseClient {
  return {
    from: (table: string) => {
      expect(table).toBe('admin_audit_logs')
      return {
        insert: async (row: Record<string, unknown>) => {
          capture?.(row)
          return insertResult
        },
      }
    },
  } as unknown as SupabaseClient
}

describe('sanitizeAuditMetadata', () => {
  it('mengizinkan key allowlist dengan nilai skalar', () => {
    expect(
      sanitizeAuditMetadata({ page: 2, page_size: 20, reason: 'audit', result: null }),
    ).toEqual({ page: 2, page_size: 20, reason: 'audit', result: null })
  })

  it('menolak key di luar allowlist (nama, jawaban, Hb)', () => {
    expect(() => sanitizeAuditMetadata({ display_name: 'Budi' })).toThrow(/tidak diizinkan/)
    expect(() => sanitizeAuditMetadata({ answers: 'Q4=often' })).toThrow(/tidak diizinkan/)
    expect(() => sanitizeAuditMetadata({ hb: 12.1 })).toThrow(/tidak diizinkan/)
  })

  it('menolak nilai non-skalar', () => {
    expect(() => sanitizeAuditMetadata({ page: { nested: true } })).toThrow(/skalar/)
    expect(() => sanitizeAuditMetadata({ count: [1, 2] })).toThrow(/skalar/)
  })

  it('metadata kosong tetap valid', () => {
    expect(sanitizeAuditMetadata(undefined)).toEqual({})
  })
})

describe('writeAudit', () => {
  it('menulis baris audit dengan metadata tersanitasi', async () => {
    let captured: Record<string, unknown> | undefined
    const client = fakeClient({ error: null }, (row) => {
      captured = row
    })

    await writeAudit(client, {
      adminUserId: 'user-c',
      action: 'view_respondent_list',
      resourceType: 'screening_session',
      metadata: { page: 1 },
    })

    expect(captured).toEqual({
      admin_user_id: 'user-c',
      action: 'view_respondent_list',
      resource_type: 'screening_session',
      resource_id: null,
      metadata: { page: 1 },
    })
  })

  it('melempar error bila insert audit gagal (dasar fail-closed)', async () => {
    const client = fakeClient({ error: { message: 'db down' } })
    await expect(
      writeAudit(client, {
        adminUserId: 'user-c',
        action: 'export_data',
        resourceType: 'screening_session',
      }),
    ).rejects.toThrow(/Gagal mencatat audit/)
  })
})
