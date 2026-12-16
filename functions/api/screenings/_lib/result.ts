import {
  isSupportedResultContractVersion,
  validateScreeningResult,
  type ScreeningResult,
} from '../../../../src/features/screening/result-contract'

export type ResultStatus = 'available' | 'not_recorded' | 'unavailable'

export interface StoredResultRow {
  result: unknown
  contract_version: string | null
}

export interface MappedStoredResult {
  result: ScreeningResult | null
  result_status: ResultStatus
}

export function mapStoredResult(
  row: StoredResultRow | null | undefined,
): MappedStoredResult {
  if (
    !row ||
    row.result === null ||
    row.result === undefined ||
    row.contract_version === null
  ) {
    return { result: null, result_status: 'not_recorded' }
  }

  if (!isSupportedResultContractVersion(row.contract_version)) {
    return { result: null, result_status: 'unavailable' }
  }

  const validation = validateScreeningResult(row.result, row.contract_version)
  if (validation.status !== 'valid') {
    return { result: null, result_status: 'unavailable' }
  }

  return { result: validation.result, result_status: 'available' }
}

export function hasSupportedResultContract(contractVersion: unknown): boolean {
  return isSupportedResultContractVersion(contractVersion)
}
