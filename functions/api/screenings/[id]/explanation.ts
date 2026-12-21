import type { PagesFunction } from '@cloudflare/workers-types'
import { logServerEvent } from '../../_lib/log'
import { enforceRateLimit } from '../../_lib/rate-limit'
import { requireUser } from '../../account/_lib/auth'
import { hasGrantedAiExplanationConsent } from '../../account/_lib/consent'
import { createPrivacyGate } from '../../ai/_lib/privacy-gate'
import { buildV2DeterministicExplanation } from '../../ai/_lib/v2-deterministic'
import { buildAiV2Input } from '../../ai/_lib/v2'
import type { AiMetadataLogger } from '../../ai/_lib/metadata'
import {
  createV2ExplanationOrchestrator,
} from '../../ai/_lib/v2-orchestrator'
import { V2_PROMPT_VERSION } from '../../ai/_lib/v2-prompt'
import {
  parseStoredV2Explanation,
  validateV2Output,
} from '../../ai/_lib/v2-output'
import { validateV2Semantics } from '../../ai/_lib/v2-semantic'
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

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function deterministicResponse(
  result: Parameters<typeof buildV2DeterministicExplanation>[0],
  consentGranted: boolean,
): Response {
  const fallback = buildV2DeterministicExplanation(result)
  return json({
    explanation_source: 'deterministic',
    summary: fallback.summary,
    factors_narrated: fallback.factors_narrated,
    disclaimer: fallback.disclaimer,
    consent_granted: consentGranted,
  })
}

function createEndpointMetadataLogger(): AiMetadataLogger {
  return {
    log(metadata) {
      logServerEvent('ai_explanation', {
        provider: metadata.provider,
        requested_model: metadata.requested_model,
        returned_model: metadata.returned_model,
        status: metadata.status,
        response_time_ms: metadata.response_time_ms,
        finish_reason: metadata.finish_reason,
      })
    },
  }
}

// POST /api/screenings/:id/explanation — narasi V2 untuk hasil milik pengguna.
// AI hanya menarasikan hasil Rule Engine V2 yang tersimpan. Gate default menolak
// dan AI default nonaktif; kegagalan provider/persistensi → fallback deterministik.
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
        .select('id, result, contract_version')
        .eq('session_id', id)
        .maybeSingle()
      if (resultRow.error) {
        throw new HttpError(500, 'Gagal membaca hasil skrining')
      }
      const mapped = mapStoredV2Result(
        resultRow.data as {
          result: unknown
          contract_version: string | null
        } | null,
      )
      if (mapped.result_status !== 'available' || !mapped.result) {
        throw new HttpError(
          409,
          'Penjelasan belum tersedia untuk sesi skrining ini',
        )
      }
      const result = mapped.result
      const resultId =
        isRecord(resultRow.data) && typeof resultRow.data.id === 'string'
          ? resultRow.data.id
          : null

      let consentGranted = false
      try {
        consentGranted = (await checkAiConsentFn(client, userId)) === true
      } catch {
        consentGranted = false
      }
      const privacyGate =
        deps.privacyGate ?? createPrivacyGate({ hasConsent: () => consentGranted })

      let orchestrator: ReturnType<typeof createOrchestratorFn>
      try {
        orchestrator = createOrchestratorFn(context.env, {
          privacyGate,
          metadataLogger: createEndpointMetadataLogger(),
        })
      } catch {
        return deterministicResponse(result, consentGranted)
      }

      // Hanya gunakan narasi tersimpan saat AI aktif, consent masih berlaku,
      // dan narasi tetap cocok dengan faktor hasil Rule Engine saat ini.
      if (consentGranted && orchestrator.config.enabled && resultId) {
        const stored = await client
          .from('screening_explanations')
          .select('explanation')
          .eq('result_id', resultId)
          .eq('prompt_version', V2_PROMPT_VERSION)
          .eq('status', 'success')
          .maybeSingle()
        if (!stored.error && stored.data) {
          const parsed = parseStoredV2Explanation(
            (stored.data as { explanation?: unknown }).explanation,
          )
          if (parsed) {
            const input = buildAiV2Input(result)
            const ids = new Set(input.factors.map((factor) => factor.factor_id))
            const validated = validateV2Output(parsed, ids)
            if (
              validated.ok &&
              validateV2Semantics(validated.value, input).ok
            ) {
              return json({
                explanation_source: 'ai',
                summary: validated.value.summary,
                factors_narrated: validated.value.factors_narrated,
                disclaimer: validated.value.disclaimer,
                consent_granted: true,
              })
            }
          }
        }
      }

      let explained: Awaited<ReturnType<typeof orchestrator.explain>>
      try {
        explained = await orchestrator.explain(result)
      } catch {
        return deterministicResponse(result, consentGranted)
      }

      if (explained.source === 'ai') {
        if (!resultId || !explained.modelId) {
          return deterministicResponse(result, consentGranted)
        }
        const { error } = await client.from('screening_explanations').upsert(
          {
            result_id: resultId,
            provider: 'TokenHarbor',
            model_id: explained.modelId,
            prompt_version: V2_PROMPT_VERSION,
            explanation: explained.output,
            status: 'success',
          },
          { onConflict: 'result_id,prompt_version' },
        )
        if (error) {
          return deterministicResponse(result, consentGranted)
        }
      }

      return json({
        explanation_source: explained.source,
        summary: explained.output.summary,
        factors_narrated: explained.output.factors_narrated,
        disclaimer: explained.output.disclaimer,
        consent_granted: consentGranted,
      })
    } catch (error) {
      return errorResponse(error)
    }
  }
}

export const onRequestPost = createExplanationHandler()