import type { TaxYearConfig } from './types'

export const CONFIG_2026: TaxYearConfig = {
  year: '2026',
  federal: {
    standardDeduction: 32200,
    zeroPercentCapGainsLimit: 98900,
    fifteenPercentCapGainsLimit: 613700,
    additionalMedicareThreshold: 250000,
    niitThreshold: 250000,
    maxCapitalLossDeduction: -3000,
    socialSecurityWageBase: 181800,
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
    standardDeduction: 11400,
    brackets: [
      { min: 0, max: 21512, rate: 0.01, offset: 0 },
      { min: 21512, max: 50998, rate: 0.02, offset: 215.12 },
      { min: 50998, max: 80490, rate: 0.04, offset: 804.84 },
      { min: 80490, max: 111732, rate: 0.06, offset: 1984.52 },
      { min: 111732, max: 141212, rate: 0.08, offset: 3859.04 },
      { min: 141212, max: 721318, rate: 0.093, offset: 6217.44 },
      { min: 721318, max: 865574, rate: 0.103, offset: 60167.30 },
      { min: 865574, max: 1442628, rate: 0.113, offset: 75025.67 },
      { min: 1442628, max: Infinity, rate: 0.123, offset: 140232.77 }
    ]
  }
}
