// Gate otorisasi runtime untuk pemanggilan AI.
//
// AI Explanation memproses data kesehatan dan mengirim temuan terstruktur ke
// penyedia eksternal (TokenHarbor). Dasar pemrosesan/pengiriman ini TIDAK
// otomatis tercakup oleh consent yang ada saat ini (`service`, `health_data`).
// Diperlukan purpose persetujuan terpisah (mis. `ai_explanation`) beserta notis
// aktif yang memuat klausa pemrosesan AI, dan itu memerlukan keputusan
// client/legal sebelum diaktifkan.
//
// Sampai keputusan itu tersedia, gate ini WAJIB fail-closed: tanpa sumber
// persetujuan yang sah, AI tidak pernah dipanggil.
export const AI_EXPLANATION_CONSENT_PURPOSE = 'ai_explanation'

export interface PrivacyGateOptions {
  // Pemeriksaan persetujuan yang sah. Hanya diisi setelah dasar pemrosesan AI
  // disetujui secara legal dan purpose-nya tercatat. Nilai apa pun selain `true`
  // dianggap menolak.
  hasConsent?: () => boolean
}

export type PrivacyGate = () => boolean

// Fail-closed: default menolak. Kesalahan pada pemeriksaan juga menolak.
export function createPrivacyGate(options: PrivacyGateOptions = {}): PrivacyGate {
  const check = options.hasConsent
  return () => {
    if (!check) return false
    try {
      return check() === true
    } catch {
      return false
    }
  }
}
