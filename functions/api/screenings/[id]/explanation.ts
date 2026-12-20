import type { PagesFunction } from '@cloudflare/workers-types'
import { enforceRateLimit } from '../../_lib/rate-limit'
import { requireUser } from '../../account/_lib/auth'
import { hasGrantedAiExplanationConsent } from '../../account/_lib/consent'
import { createPrivacyGate } from '../../ai/_lib/privacy-gate'
import { buildV2DeterministicExplanation } from '../../ai/_lib/v2-deterministic'
import {
  createV2ExplanationOrchestrator,
} from '../../ai/_lib/v2-orchestrator'
import { HttpError } from '../../admin/_lib/authorize'
import { errorResponse, json } from '../../admin/_lib/guard'
import type { Env } from '../../admin/_lib/types'
import { mapStoredV2Result } from '../v2'

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export interface ExplanationHandlerDeps {
  requireUser?: typeof requireUser
  privacyGate?: () => boolean
  checkAiConsent?: typeof hasGrantedAiExplanationConsent
  createOrchestrator?: typeof createV2ExplanationOrchestrator
}

// POST /api/screenings/:id/explanation — narasi V2 untuk hasil milik pengguna.
// AI hanya menarasikan hasil Rule Engine V2 yang tersimpan. Gate default menolak
// dan AI default nonaktif; kegagalan provider → fallback deterministik.
export function createExplanationHandler(
  deps: ExplanationHandlerDeps = {},
): PagesFunction<Env> {
  const requireUserFn = deps.requireUser ?? requireUser
  const createOrchestratorFn =
    deps.createOrchestrator ?? createV2ExplanationOrchestrator
  const checkAiConsentFn = deps.checkAiConsent ?? hasGrantedAiExplanationConsent

  return async (context) => {
    try {
      const id = context.params.id
      if (typeof id !== 'string' || !UUID_PATTERN.test(id)) {
        throw new HttpError(400, 'ID sesi tidak valid')
      }

      const { client, userId } = await requireUserFn(
        context.request,
        context.env,
      )
      await enforceRateLimit(context.env, 'ai_explanation', userId)
      const session = await client
        .from('screening_sessions')
        .select('id, user_id, status')
        .eq('id', id)
        .maybeSingle()
      if (session.error) {
        throw new HttpError(500, 'Gagal membaca sesi skrining')
      }
      if (!session.data || session.data.user_id !== userId) {
        throw new HttpError(404, 'Sesi skrining tidak ditemukan')
      }

      const resultRow = await client
        .from('screening_results')
        .select('result, contract_version')
        .eq('session_id', id)
        .maybeSingle()
      if (resultRow.error) {
        throw new HttpError(500, 'Gagal membaca hasil skrining')
      }
      const mapped = mapStoredV2Result(
        resultRow.data as { result: unknown; contract_version: string | null } | null,
      )
      if (mapped.result_status !== 'available' || !mapped.result) {
        throw new HttpError(
          409,
          'Penjelasan belum tersedia untuk sesi skrining ini',
        )
      }
      const result = mapped.result

      let consentGranted = false
      try {
        consentGranted = (await checkAiConsentFn(client, userId)) === true
      } catch {
        consentGranted = false
      }
      const privacyGate =
        deps.privacyGate ?? createPrivacyGate({ hasConsent: () => consentGranted })

      try {
        const orchestrator = createOrchestratorFn(context.env, { privacyGate })
        const explained = await orchestrator.explain(result)
        return json({
          explanation_source: explained.source,
          summary: explained.output.summary,
          factors_narrated: explained.output.factors_narrated,
          disclaimer: explained.output.disclaimer,
          consent_granted: consentGranted,
        })
      } catch {
        const fallback = buildV2DeterministicExplanation(result)
        return json({
          explanation_source: 'deterministic',
          summary: fallback.summary,
          factors_narrated: fallback.factors_narrated,
          disclaimer: fallback.disclaimer,
          consent_granted: consentGranted,
        })
      }
    } catch (error) {
      return errorResponse(error)
    }
  }
}

export const onRequestPost = createExplanationHandler()