import type { TaxYearConfig } from './types'

export const CONFIG_2027: TaxYearConfig = {
  year: '2027',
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
    standardDeduction: 11700,
    brackets: [
      { min: 0, max: 22050, rate: 0.01, offset: 0 },
      { min: 22050, max: 52273, rate: 0.02, offset: 220.50 },
      { min: 52273, max: 82502, rate: 0.04, offset: 824.96 },
      { min: 82502, max: 114525, rate: 0.06, offset: 2034.12 },
      { min: 114525, max: 144742, rate: 0.08, offset: 3955.50 },
      { min: 144742, max: 739351, rate: 0.093, offset: 6372.86 },
      { min: 739351, max: 887213, rate: 0.103, offset: 61671.50 },
      { min: 887213, max: 1478694, rate: 0.113, offset: 76901.29 },
      { min: 1478694, max: Infinity, rate: 0.123, offset: 143738.64 }
    ]
  }
}
