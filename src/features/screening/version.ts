export const QUESTIONNAIRE_VERSION = '1.1'
export const ENGINE_VERSION = 'hemosys-engine/1.0.0'
export const RULESET_VERSION = 'hemosys-ruleset/1.0.0'
export const RESULT_CONTRACT_VERSION = 'hemosys-result/1.0'

export const VERSION_METADATA = {
  questionnaire: QUESTIONNAIRE_VERSION,
  engine: ENGINE_VERSION,
  ruleset: RULESET_VERSION,
  resultContract: RESULT_CONTRACT_VERSION,
} as const

export type VersionMetadata = typeof VERSION_METADATA
