import type { UserInputStore } from '../stores/UserInputStore'
import { Schedule1 } from './Schedule1'
import { ScheduleA, type DeductionProvider } from './ScheduleA'
import { ScheduleD, type CapitalGainsProvider } from './ScheduleD'
import { Schedule2, type CalculationProvider } from './Schedule2'
import { Schedule3, type CreditProvider } from './Schedule3'
import { TaxForm } from './TaxForm'
import { Form8863, type EducationCreditProvider } from './8863'
import { QualifiedDividendsAndCapitalGainsWorksheet, type QualifiedDividendsAndCapitalGainsProvider } from './QualifiedDividendsAndCapitalGainsWorksheet'
import { Logger } from '../utils/Logger'
import { CONFIG_2026, type TaxYearConfig, type TaxBracket, type EducationCreditConfig } from '../config/taxYears'

// magic numbers for tax year 2026 (kept for backwards compatibility)
export const STANDARD_DEDUCTION = CONFIG_2026.federal.standardDeduction
export const ZERO_PERCENT_CAP_GAINS_LIMIT = CONFIG_2026.federal.zeroPercentCapGainsLimit
export const FIFTEEN_PERCENT_CAP_GAINS_LIMIT = CONFIG_2026.federal.fifteenPercentCapGainsLimit
export const ADDITIONAL_MEDICARE_TAX_THRESHOLD = CONFIG_2026.federal.additionalMedicareThreshold
export const NIIT_THRESHOLD = CONFIG_2026.federal.niitThreshold
export const MAX_CAPITAL_LOSS_DEDUCTION = CONFIG_2026.federal.maxCapitalLossDeduction
export const TAX_BRACKETS = CONFIG_2026.federal.brackets

// https://www.irs.gov/pub/irs-pdf/f1040.pdf
export class Form1040 extends TaxForm
  implements CalculationProvider,
  CapitalGainsProvider,
  DeductionProvider,
  CreditProvider,
  EducationCreditProvider,
  QualifiedDividendsAndCapitalGainsProvider {
  // This class will represent the 1040 tax form

  protected store: UserInputStore
  protected config: TaxYearConfig

  private schedule1: Schedule1
  private schedule2: Schedule2
  private schedule3: Schedule3
  private scheduleA: ScheduleA
  private scheduleD: ScheduleD
  private form8863: Form8863

  constructor(store: UserInputStore, config: TaxYearConfig = CONFIG_2026) {
    super()
    this.store = store
    this.config = config
    this.schedule1 = new Schedule1(this)
    this.schedule2 = new Schedule2(this)
    this.schedule3 = new Schedule3(this)
    this.scheduleA = new ScheduleA(this)
    this.scheduleD = new ScheduleD(this)
    this.form8863 = new Form8863(this)

    this.calculations = {
      line1a: () => this.store.totalW2Income - this.store.totalDeductions, // W2 box 1
      line1z: () => this.calculations.line1a(),
      line2a: () => this.store.taxFreeInterest, // not used yet
      line2b: () => this.store.taxableInterest,
      line3a: () => this.store.qualifiedDividends,
      line3b: () => this.store.totalDividends,
      line4a: () => this.store.totalRothConversions, // IRA distributions
      line4b: () => this.store.totalRothConversions, // Taxable amount (Roth conversions)
      line7: () => Math.max(this.scheduleD.line16, this.config.federal.maxCapitalLossDeduction), // From Schedule D
      line8: () => this.schedule1.additionalIncome, // From Schedule 1
      line10: () => this.schedule1.incomeAdjustments, // From Schedule 1
      line9: () => this.calculations.line1z() + this.calculations.line2b() + this.calculations.line3b() + this.calculations.line4b() + this.calculations.line7() + this.calculations.line8(), // Total income
      line11: () => this.calculations.line9() - this.calculations.line10(), // Adjusted Gross Income
      line12: () => this.scheduleA.deduction, // Deduction from Schedule A
      line13: () => 0, // qualified business income deduction, 8995,8995-A
      line14: () => this.calculations.line12() + this.calculations.line13(), // Total deduction
      line15: () => Math.max(this.calculations.line11() - this.calculations.line14(), 0), // Taxable Income
      line16: () => new QualifiedDividendsAndCapitalGainsWorksheet(this).calculateTax(), // Qualified Dividends and Capital Gains Tax Worksheet
      line17: () => this.schedule2.tax, // Additional Taxes from Schedule 2
      line18: () => this.calculations.line16() + this.calculations.line17(), // Total Tax
      line19: () => 0, // child tax credit
      line20: () => this.schedule3.nonRefundableCredits, // Non-refundable credits from Schedule 3
      line21: () => this.calculations.line19() + this.calculations.line20(), // Total credits
      line22: () => Math.max(this.calculations.line18() - this.calculations.line21(), 0), // Total tax after credits
      line23: () => this.schedule2.otherTaxes, // Other Taxes from Schedule 2
      line24: () => this.calculations.line22() + this.calculations.line23(), // Total Tax
      line25a: () => this.store.totalWithholding, // Total withholding from W2
      line26: () => this.store.totalEstimatedTaxPaid, // Total estimated tax paid
      line33: () => this.calculations.line25a() + this.calculations.line26(), // Total payments
      line34: () => Math.round(Math.max(this.calculations.line33() - this.calculations.line24(), 0)), // Refund
      line37: () => Math.round(Math.max(this.calculations.line24() - this.calculations.line33(), 0)) // Amount owed
    }
  }

  get tax(): number {
    // Total income
    Logger.log('Total Income:', this.calculations.line9())

    // Qualified dividends and Capital Gains Tax Worksheet
    Logger.log('Qualified Dividends and Capital Gains Tax Worksheet:', this.calculations.line16())

    // TODO Schedule 2 line 3
    Logger.log('Additional Taxes from Schedule 2:', this.calculations.line17())

    // // TODO schedule 3 line 8
    Logger.log('Non-refundable credits from Schedule 3:', this.calculations.line20())

    // Schedule 2 line 21 other taxes
    Logger.log('Other Taxes from Schedule 2:', this.calculations.line23())

    // total tax
    Logger.log('Total Tax:', this.calculations.line24())

    return Math.round(this.calculations.line24())
  }

  get payments(): number {
    return Math.round(this.calculations.line33())
  }

  get selfEmploymentTax(): number {
    return Math.round(this.schedule2.selfEmploymentTax)
  }

  get refund(): number {
    // if negative, return 0
    return Math.max(this.calculations.line34(), 0)
  }

  get owed(): number {
    // if negative, return 0
    return Math.max(this.calculations.line37(), 0)
  }

  get nonRefundableCredits(): number {
    return this.schedule3.nonRefundableCredits
  }

  get lifetimeLearningCredit(): number {
    return this.form8863.lifetimeLearningCredit()
  }

  get tentativeLifetimeLearningCredit(): number {
    return this.form8863.tentativeCredit()
  }

  get educationCreditPhaseoutRatio(): number {
    return this.form8863.phaseoutRatio()
  }

  // CalculationProvider implementation
  getMedicareWages(): number {
    return this.store.totalW2Income - this.store.hsaContribution
  }

  getAgi(): number {
    return this.calculations.line11()
  }

  getDeduction(): number {
    return this.calculations.line12()
  }

  getModifiedAGI(): number {
    return this.getAgi() + this.store.taxFreeInterest
  }

  getTaxableInterest(): number {
    return this.store.taxableInterest
  }

  getOrdinaryDividends(): number {
    return this.store.totalDividends
  }

  getNetCapitalGain(): number {
    return this.store.longTermCapitalGains + this.store.shortTermCapitalGains
  }

  getTotalBusinessProfit(): number {
    return this.store.totalBusinessProfit
  }

  getW2Income(): number {
    return this.store.totalW2Income
  }

  getSelfEmploymentIncome(): number {
    return this.store.totalBusinessProfit * 0.9235
  }

  // CapitalGainsProvider implementation
  getLongTermCapitalGains(): number {
    return this.store.longTermCapitalGains
  }

  getShortTermCapitalGains(): number {
    return this.store.shortTermCapitalGains
  }

  // DeductionProvider implementation
  getPropertyTaxes(): number {
    return this.store.propertyTaxes
  }

  getStandardDeduction(): number {
    return this.config.federal.standardDeduction
  }

  // CreditProvider implementation
  getForeignTaxCredit(): number {
    return this.store.foreignTaxCredit
  }

  getEducationCredit(): number {
    return this.form8863.lifetimeLearningCredit()
  }

  // EducationCreditProvider implementation
  getQualifiedEducationExpenses(): number {
    return this.store.qualifiedEducationExpenses
  }

  getTaxBeforeCredits(): number {
    return this.calculations.line18()
  }

  getOtherNonRefundableCredits(): number {
    return this.schedule3.foreignTaxCredit
  }

  getEducationCreditConfig(): EducationCreditConfig {
    return this.config.federal.educationCredit
  }

  // Additional Medicare & NIIT provider implementations
  getAdditionalMedicareTaxThreshold(): number {
    return this.config.federal.additionalMedicareThreshold
  }

  getNIITThreshold(): number {
    return this.config.federal.niitThreshold
  }

  // ScheduleSE provider implementation
  getSocialSecurityWageBase(): number {
    return this.config.federal.socialSecurityWageBase
  }

  // QualifiedDividendsAndCapitalGainsProvider implementation
  getTaxableIncome(): number {
    return this.calculations.line15()
  }

  getQualifiedDividends(): number {
    return this.calculations.line3a()
  }

  getZeroPercentCapGainsLimit(): number {
    return this.config.federal.zeroPercentCapGainsLimit
  }

  getFifteenPercentCapGainsLimit(): number {
    return this.config.federal.fifteenPercentCapGainsLimit
  }

  getTaxBrackets(): TaxBracket[] {
    return this.config.federal.brackets
  }

  getTaxYear(): string {
    return this.config.year
  }

  get marginalTaxBracket(): { rate: number, remaining: number } {
    const taxableIncome = this.calculations.line15()
    const bracket = this.config.federal.brackets.find((b) => taxableIncome >= b.min && taxableIncome <= b.max)

    if (!bracket) {
      // Should not happen given the catch-all last bracket, but safe fallback
      return { rate: 0, remaining: 0 }
    }

    return {
      rate: bracket.rate,
      remaining: bracket.max === Infinity ? Infinity : bracket.max - taxableIncome
    }
  }
}