export interface TaxBracket {
  min: number
  max: number
  rate: number
  offset: number
}

export interface FederalTaxConfig {
  standardDeduction: number
  zeroPercentCapGainsLimit: number
  fifteenPercentCapGainsLimit: number
  additionalMedicareThreshold: number
  niitThreshold: number
  maxCapitalLossDeduction: number
  socialSecurityWageBase: number
  brackets: TaxBracket[]
}

export interface CaliforniaTaxConfig {
  standardDeduction: number
  brackets: TaxBracket[]
}

export interface TaxYearConfig {
  year: string
  federal: FederalTaxConfig
  california: CaliforniaTaxConfig
}
