import type { ScreeningV2Result } from '../../../../src/features/screening/v2/result-contract'
import type { AiV2NarrativeOutput } from './v2'
import { V2_DISCLAIMER, V2_NEUTRAL_SUMMARY } from './v2-output'

// Fallback deterministik: narasi disusun hanya dari hasil Rule Engine V2
// (faktor, edukasi, anjuran) tanpa memanggil provider.
export function buildV2DeterministicExplanation(
  result: ScreeningV2Result,
): AiV2NarrativeOutput {
  const factors = result.factors_to_consider
  if (factors.length === 0) {
    return {
      summary: V2_NEUTRAL_SUMMARY,
      factors_narrated: [],
      disclaimer: V2_DISCLAIMER,
    }
  }

  return {
    summary: `Terdapat ${factors.length} faktor yang perlu diperhatikan berdasarkan jawaban yang diberikan.`,
    factors_narrated: factors.map((factor) => ({
      factor_id: factor.factor_id,
      explanation: [factor.label + '.', ...factor.education, ...factor.follow_up]
        .join(' ')
        .trim(),
    })),
    disclaimer: V2_DISCLAIMER,
  }
}