import type { SupabaseClient } from '@supabase/supabase-js'
import {
  REQUIRED_CONSENT_PURPOSES,
  type ConsentPurpose,
} from '../../../../src/features/privacy/constants'
import { AI_EXPLANATION_CONSENT_PURPOSE } from '../../ai/_lib/privacy-gate'
import { HttpError } from '../../admin/_lib/authorize'

export const CONSENT_RECORD_COLUMNS =
  'purpose, status, notice_version, decided_at, actor_type, age_band_at_consent'

export interface ConsentNotice {
  version: string
  title: string
  content_url: string | null
  effective_from: string
}

export interface ConsentRecordRow {
  purpose: string
  status: 'granted' | 'withdrawn'
  notice_version: string
  decided_at: string
  actor_type?: string
  age_band_at_consent?: string | null
}

export interface ConsentOverview {
  notice: ConsentNotice | null
  age_band: string | null
  consents: ConsentRecordRow[]
  latest: Record<string, ConsentRecordRow>
  can_use_health_data: boolean
  guardian_required: boolean
  guardian_consent_status: 'not_required' | 'not_available'
}

export function latestConsentByPurpose(
  rows: ConsentRecordRow[],
): Record<string, ConsentRecordRow> {
  const latest: Record<string, ConsentRecordRow> = {}
  for (const row of rows) {
    const current = latest[row.purpose]
    if (!current || row.decided_at > current.decided_at) {
      latest[row.purpose] = row
    }
  }
  return latest
}

export async function getActiveNotice(
  client: SupabaseClient,
): Promise<ConsentNotice | null> {
  const { data, error } = await client
    .from('consent_notices')
    .select('version, title, content_url, effective_from')
    .eq('active', true)
    .order('effective_from', { ascending: false })
    .limit(1)
    .maybeSingle()
  if (error) throw new HttpError(500, 'Gagal membaca notis privasi')
  return data
}

export async function getOwnAgeBand(
  client: SupabaseClient,
  userId: string,
): Promise<string | null> {
  const { data, error } = await client
    .from('profile_age_bands')
    .select('age_band')
    .eq('user_id', userId)
    .maybeSingle()
  if (error) throw new HttpError(500, 'Gagal membaca kelompok usia')
  return data?.age_band ?? null
}

async function getConsentRows(
  client: SupabaseClient,
  userId: string,
  noticeVersion?: string,
): Promise<ConsentRecordRow[]> {
  let query = client
    .from('consent_records')
    .select(CONSENT_RECORD_COLUMNS)
    .eq('user_id', userId)
  if (noticeVersion) query = query.eq('notice_version', noticeVersion)
  const { data, error } = await query.order('decided_at', { ascending: false })
  if (error) throw new HttpError(500, 'Gagal membaca catatan persetujuan')
  return (data ?? []) as ConsentRecordRow[]
}

export async function getConsentOverview(
  client: SupabaseClient,
  userId: string,
): Promise<ConsentOverview> {
  const notice = await getActiveNotice(client)
  const ageBand = await getOwnAgeBand(client, userId)
  const consents = await getConsentRows(client, userId)
  const latest = latestConsentByPurpose(consents)

  const granted = (purpose: ConsentPurpose) =>
    latest[purpose]?.status === 'granted' &&
    (!notice || latest[purpose]?.notice_version === notice.version)

  const canUseHealthData = REQUIRED_CONSENT_PURPOSES.every((purpose) =>
    granted(purpose),
  )
  const guardianRequired = ageBand === 'under_12' || ageBand === '12_15'

  return {
    notice,
    age_band: ageBand,
    consents,
    latest,
    can_use_health_data: canUseHealthData,
    guardian_required: guardianRequired,
    guardian_consent_status: guardianRequired ? 'not_available' : 'not_required',
  }
}

// Fail-closed: error database atau notis tidak tersedia berarti belum boleh
// memproses data kesehatan. Keputusan hanya dari baris server, bukan body.
export async function hasGrantedHealthConsent(
  client: SupabaseClient,
  userId: string,
): Promise<boolean> {
  const notice = await getActiveNotice(client)
  if (!notice) return false

  const rows = await getConsentRows(client, userId, notice.version)
  const latest = latestConsentByPurpose(rows)
  return REQUIRED_CONSENT_PURPOSES.every(
    (purpose) => latest[purpose]?.status === 'granted',
  )
}

// Gate AI Explanation: purpose `ai_explanation` harus granted pada versi notis
// aktif milik pengguna. Fail-closed: notis tidak tersedia -> false; error DB
// dilempar (pemanggil wajib menangkap dan menolak). BELUM diaktifkan: purpose
// ini tidak diminta saat onboarding sampai keputusan client/legal tersedia.
export async function hasGrantedAiExplanationConsent(
  client: SupabaseClient,
  userId: string,
): Promise<boolean> {
  const notice = await getActiveNotice(client)
  if (!notice) return false

  const rows = await getConsentRows(client, userId, notice.version)
  const latest = latestConsentByPurpose(rows)
  return latest[AI_EXPLANATION_CONSENT_PURPOSE]?.status === 'granted'
}