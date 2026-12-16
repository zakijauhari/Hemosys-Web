import type { PagesFunction } from '@cloudflare/workers-types'
import { logServerEvent } from '../../_lib/log'
import { enforceRateLimit } from '../../_lib/rate-limit'
import { requireUser } from '../../account/_lib/auth'
import { buildDeterministicExplanation } from '../../ai/_lib/deterministic'
import type { AiExecutionMetadata } from '../../ai/_lib/metadata'
import {
  createExplanationOrchestrator,
  type OrchestrationResult,
} from '../../ai/_lib/orchestrator'
import { createPrivacyGate } from '../../ai/_lib/privacy-gate'
import { hasGrantedAiExplanationConsent } from '../../account/_lib/consent'
import { HttpError } from '../../admin/_lib/authorize'
import { errorResponse, json } from '../../admin/_lib/guard'
import type { Env } from '../../admin/_lib/types'
import { mapStoredResult } from '../_lib/result'

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

const SESSION_COLUMNS = 'id, user_id, status'

export interface ExplanationHandlerDeps {
  requireUser?: typeof requireUser
  privacyGate?: () => boolean
  checkAiConsent?: typeof hasGrantedAiExplanationConsent
  createOrchestrator?: typeof createExplanationOrchestrator
}

function publicExplanation(result: OrchestrationResult) {
  const output = result.output
  return {
    explanation_source: result.source,
    summary: output.summary,
    findings_explained: output.findings_explained,
    education_links: output.education_links,
    next_steps: output.next_steps,
    consistency_notes:
      'consistency_notes' in output ? output.consistency_notes : [],
    disclaimer: output.disclaimer,
  }
}

function deterministicExplanation(result: Parameters<typeof buildDeterministicExplanation>[0]) {
  const explanation = buildDeterministicExplanation(result)
  return {
    explanation_source: 'deterministic' as const,
    summary: explanation.summary,
    findings_explained: explanation.findings_explained,
    education_links: explanation.education_links,
    next_steps: explanation.next_steps,
    consistency_notes: explanation.consistency_notes,
    disclaimer: explanation.disclaimer,
  }
}

// POST /api/screenings/:id/explanation
// Penjelasan hanya dibuat untuk hasil milik pengguna yang sudah tersimpan.
// Privacy gate default menolak; AI tidak pernah dipaksa aktif di endpoint ini.
export function createExplanationHandler(
  deps: ExplanationHandlerDeps = {},
): PagesFunction<Env> {
  const requireUserFn = deps.requireUser ?? requireUser
  const createOrchestratorFn =
    deps.createOrchestrator ?? createExplanationOrchestrator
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
        .select(SESSION_COLUMNS)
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

      const mapped = mapStoredResult(resultRow.data)
      if (mapped.result_status !== 'available' || !mapped.result) {
        throw new HttpError(
          409,
          'Penjelasan belum tersedia untuk sesi skrining ini',
        )
      }

      const metadataLogger = {
        log(metadata: AiExecutionMetadata) {
          // Hanya metadata operasional; tidak ada prompt/jawaban/data kesehatan.
          logServerEvent('ai_explanation', {
            aiStatus: metadata.status,
            provider: metadata.provider,
            model: metadata.requested_model,
            durationMs: metadata.response_time_ms,
            finishReason: metadata.finish_reason,
          })
        },
      }

      // Gate memakai identitas hasil autentikasi (userId), bukan body request.
      // Consent dibaca sekali; kegagalan/DB error => tetap menolak.
      let privacyGate = deps.privacyGate
      if (!privacyGate) {
        let granted = false
        try {
          granted = (await checkAiConsentFn(client, userId)) === true
        } catch {
          granted = false
        }
        privacyGate = createPrivacyGate({ hasConsent: () => granted })
      }

      try {
        const orchestrator = createOrchestratorFn(context.env, {
          privacyGate,
          metadataLogger,
        })
        return json(publicExplanation(await orchestrator.explain(mapped.result)))
      } catch {
        // Kesalahan konfigurasi/provider tidak boleh menghilangkan fallback.
        return json(deterministicExplanation(mapped.result))
      }
    } catch (error) {
      return errorResponse(error)
    }
  }
}

export const onRequestPost = createExplanationHandler()