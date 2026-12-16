export const PRIVACY_NOTICE_VERSION = 'sirani-privacy-2026-12-draft'
export const PRIVACY_NOTICE_PATH = '/privacy'

export const CONSENT_PURPOSES = [
  'service',
  'health_data',
  'ai_explanation',
] as const
export type ConsentPurpose = (typeof CONSENT_PURPOSES)[number]

export const REQUIRED_CONSENT_PURPOSES = ['service', 'health_data'] as const