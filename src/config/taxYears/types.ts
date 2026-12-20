export interface TaxBracket {
  min: number
  max: number
  rate: number
  offset: number
}

export interface EducationCreditConfig {
  maxQualifiedExpenses: number
  creditRate: number
  phaseoutStart: number
  phaseoutEnd: number
}

export interface FederalTaxConfig {
  standardDeduction: number
  zeroPercentCapGainsLimit: number
  fifteenPercentCapGainsLimit: number
  additionalMedicareThreshold: number
  niitThreshold: number
  maxCapitalLossDeduction: number
  socialSecurityWageBase: number
  educationCredit: EducationCreditConfig
  brackets: TaxBracket[]
}

export interface CaliforniaTaxConfig {
  standardDeduction: number
  brackets: TaxBracket[]
}

export type ConfigStatus = 'projected' | 'finalized'

export interface TaxYearMetadata {
  federalStatus: ConfigStatus
  federalSource: string
  ssaWageBaseStatus: ConfigStatus
  ssaWageBaseSource: string
  californiaStatus: ConfigStatus
  californiaSource: string
  formsVerifiedDate: string
  notes?: string
}

export interface TaxYearConfig {
  year: string
  metadata: TaxYearMetadata
  federal: FederalTaxConfig
  california: CaliforniaTaxConfig
}
