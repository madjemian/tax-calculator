import type { TaxYearConfig } from './types'
import { CONFIG_2026 } from './2026'
import { CONFIG_2027 } from './2027'

export * from './types'
export { CONFIG_2026 } from './2026'
export { CONFIG_2027 } from './2027'

export const SUPPORTED_TAX_YEARS = ['2026', '2027'] as const
export type SupportedTaxYear = typeof SUPPORTED_TAX_YEARS[number]
export const DEFAULT_TAX_YEAR: SupportedTaxYear = '2026'

export const TAX_YEAR_CONFIGS: Record<string, TaxYearConfig> = {
  '2026': CONFIG_2026,
  '2027': CONFIG_2027,
}

export function getTaxYearConfig(year: string): TaxYearConfig {
  return TAX_YEAR_CONFIGS[year] || CONFIG_2026
}
