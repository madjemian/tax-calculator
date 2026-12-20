import type { TaxYearConfig } from './types'

export const CONFIG_2027: TaxYearConfig = {
  year: '2027',
  metadata: {
    federalStatus: 'finalized',
    federalSource: 'IRS Rev. Proc. 2026-35 (IR-2026-133)',
    ssaWageBaseStatus: 'finalized',
    ssaWageBaseSource: 'SSA 2027 OASDI Contribution & Benefit Base ($192,300)',
    californiaStatus: 'projected',
    californiaSource: 'Projected +2.5% from finalized 2026 CA FTB Schedule Y (final FTB release expected Fall 2027)',
    formsVerifiedDate: '2026-12-20',
    notes: 'Federal and SSA parameters finalized; California brackets are projected until Fall 2027 FTB indexing.',
  },
  federal: {
    standardDeduction: 33200,
    zeroPercentCapGainsLimit: 102100,
    fifteenPercentCapGainsLimit: 633600,
    additionalMedicareThreshold: 250000,
    niitThreshold: 250000,
    maxCapitalLossDeduction: -3000,
    socialSecurityWageBase: 192300,
    educationCredit: {
      maxQualifiedExpenses: 10000,
      creditRate: 0.20,
      phaseoutStart: 160000,
      phaseoutEnd: 180000,
    },
    brackets: [
      { min: 0, max: 25600, rate: 0.10, offset: 0 },
      { min: 25600, max: 104050, rate: 0.12, offset: 2560 },
      { min: 104050, max: 218250, rate: 0.22, offset: 11974 },
      { min: 218250, max: 416650, rate: 0.24, offset: 37098 },
      { min: 416650, max: 529100, rate: 0.32, offset: 84714 },
      { min: 529100, max: 793650, rate: 0.35, offset: 120698 },
      { min: 793650, max: Infinity, rate: 0.37, offset: 213290.5 }
    ]
  },
  california: {
    standardDeduction: 12100,
    brackets: [
      { min: 0, max: 23484, rate: 0.01, offset: 0 },
      { min: 23484, max: 55672, rate: 0.02, offset: 234.84 },
      { min: 55672, max: 87866, rate: 0.04, offset: 878.60 },
      { min: 87866, max: 121970, rate: 0.06, offset: 2166.36 },
      { min: 121970, max: 154154, rate: 0.08, offset: 4212.60 },
      { min: 154154, max: 787424, rate: 0.093, offset: 6787.32 },
      { min: 787424, max: 944900, rate: 0.103, offset: 65681.43 },
      { min: 944900, max: 1574836, rate: 0.113, offset: 81901.46 },
      { min: 1574836, max: Infinity, rate: 0.123, offset: 153084.23 }
    ]
  }
}
