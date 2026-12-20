import type { SupabaseClient } from '@supabase/supabase-js'

export type AuditMetadataValue = string | number | boolean | null
export type AuditMetadata = Record<string, AuditMetadataValue>

// Harus sama dengan trigger private.validate_audit_metadata.
export const AUDIT_METADATA_KEYS = [
  'count',
  'format',
  'page',
  'page_size',
  'period',
  'reason',
  'result',
  'status',
] as const

// Aksi yang disetujui. Operasi sensitif wajib menulis audit sebelum eksekusi.
export const AUDIT_ACTIONS = {
  listRespondents: 'view_respondent_list',
  viewScreeningDetail: 'view_screening_detail',
  viewScreeningStats: 'view_screening_stats',
  exportData: 'export_data',
  deleteAccount: 'delete_account',
  changeRole: 'change_role',
  viewDeletionRequests: 'view_deletion_requests',
  reviewDeletionRequest: 'review_deletion_request',
} as const

export function sanitizeAuditMetadata(
  input: Record<string, unknown> | undefined,
): AuditMetadata {
  const metadata: AuditMetadata = {}
  for (const [key, value] of Object.entries(input ?? {})) {
    if (!(AUDIT_METADATA_KEYS as readonly string[]).includes(key)) {
      throw new Error(`Key metadata audit tidak diizinkan: ${key}`)
    }
    if (
      value !== null &&
      typeof value !== 'string' &&
      typeof value !== 'number' &&
      typeof value !== 'boolean'
    ) {
      throw new Error(`Nilai metadata audit harus skalar: ${key}`)
    }
    metadata[key] = value
  }
  return metadata
}

export interface AuditEntry {
  adminUserId: string
  action: string
  resourceType: string
  resourceId?: string | null
  metadata?: Record<string, unknown>
}

export async function writeAudit(
  client: SupabaseClient,
  entry: AuditEntry,
): Promise<void> {
  const metadata = sanitizeAuditMetadata(entry.metadata)
  const { error } = await client.from('admin_audit_logs').insert({
    admin_user_id: entry.adminUserId,
    action: entry.action,
    resource_type: entry.resourceType,
    resource_id: entry.resourceId ?? null,
    metadata,
  })
  if (error) throw new Error(`Gagal mencatat audit: ${error.message}`)
}
