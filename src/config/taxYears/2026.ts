import type { TaxYearConfig } from './types'

export const CONFIG_2026: TaxYearConfig = {
  year: '2026',
  metadata: {
    federalStatus: 'finalized',
    federalSource: 'IRS Rev. Proc. 2025-32',
    ssaWageBaseStatus: 'finalized',
    ssaWageBaseSource: 'SSA 2026 OASDI Contribution & Benefit Base ($184,500)',
    californiaStatus: 'finalized',
    californiaSource: 'CA FTB 2026 Annual Indexing / Schedule Y (3.4% CCPI)',
    formsVerifiedDate: '2026-12-20',
    notes: 'All 2026 federal, SSA, and California Schedule Y parameters finalized.',
  },
  federal: {
    standardDeduction: 32200,
    zeroPercentCapGainsLimit: 98900,
    fifteenPercentCapGainsLimit: 613700,
    additionalMedicareThreshold: 250000,
    niitThreshold: 250000,
    maxCapitalLossDeduction: -3000,
    socialSecurityWageBase: 184500,
    educationCredit: {
      maxQualifiedExpenses: 10000,
      creditRate: 0.20,
      phaseoutStart: 160000,
      phaseoutEnd: 180000,
    },
    brackets: [
      { min: 0, max: 24800, rate: 0.10, offset: 0 },
      { min: 24800, max: 100800, rate: 0.12, offset: 2480 },
      { min: 100800, max: 211400, rate: 0.22, offset: 11720 },
      { min: 211400, max: 403550, rate: 0.24, offset: 36192 },
      { min: 403550, max: 512450, rate: 0.32, offset: 82344 },
      { min: 512450, max: 768700, rate: 0.35, offset: 117144 },
      { min: 768700, max: Infinity, rate: 0.37, offset: 208606.5 }
    ]
  },
  california: {
    standardDeduction: 11800,
    brackets: [
      { min: 0, max: 22912, rate: 0.01, offset: 0 },
      { min: 22912, max: 54314, rate: 0.02, offset: 229.12 },
      { min: 54314, max: 85722, rate: 0.04, offset: 857.16 },
      { min: 85722, max: 118996, rate: 0.06, offset: 2113.48 },
      { min: 118996, max: 150394, rate: 0.08, offset: 4109.92 },
      { min: 150394, max: 768218, rate: 0.093, offset: 6621.76 },
      { min: 768218, max: 921854, rate: 0.103, offset: 64079.39 },
      { min: 921854, max: 1536426, rate: 0.113, offset: 79903.90 },
      { min: 1536426, max: Infinity, rate: 0.123, offset: 149350.54 }
    ]
  }
}
