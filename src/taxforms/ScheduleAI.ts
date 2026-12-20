import { UserInputStore } from '../stores/UserInputStore'
import { TaxFormFactory } from './TaxFormFactory'
import type { QuarterlyData } from '../types'

export const PERIODS = [
  { name: 'Jan 1 - Mar 31', months: 3, factor: 4, label: 'Q1' },
  { name: 'Jan 1 - May 31', months: 5, factor: 2.4, label: 'Q2' },
  { name: 'Jan 1 - Aug 31', months: 8, factor: 1.5, label: 'Q3' },
  { name: 'Jan 1 - Dec 31', months: 12, factor: 1, label: 'Q4' },
] as const

// IRS Form 2210, Schedule AI, Line 20 applicable percentages.
// These already incorporate the 90% current-year safe harbor (25%, 50%, 75%, 100% of 90%).
export const INSTALLMENT_RATIOS = [0.225, 0.45, 0.675, 0.90]

export interface ScheduleAIOptions {
  priorYearTax?: number
  priorYearSafeHarborRate?: number // 1.0 (100% if prior AGI <= $150k) or 1.1 (110% if prior AGI > $150k)
}

export interface SafeHarborSummary {
  currentYearTax: number
  currentYearSafeHarbor: number       // Form 2210 Line 5: 90% of current-year tax
  priorYearTax: number
  priorYearSafeHarborRate: number     // 1.0 or 1.1
  priorYearSafeHarbor: number | null  // Form 2210 Line 8: 100%/110% of prior-year tax (null if not set)
  requiredAnnualPayment: number       // Form 2210 Line 9: smaller of Line 5 or Line 8
  regularQuarterlyInstallment: number // Schedule AI Line 24: 25% of Line 9
  isPriorYearCapBinding: boolean      // true if prior-year safe harbor is lower than 90% of current-year tax
}

export interface ScheduleAICalculationResult {
  periodName: string
  periodW2: number
  periodBusinessProfit: number
  periodInvestment: number
  periodOptions: number
  periodRothConversions: number
  totalPeriodIncome: number
  annualizationFactor: number
  annualizedGross: number
  annualizedAGI: number
  annualizedTax: number
  annualizedCumulativeTax: number // Schedule AI Line 21: annualizedTax * installmentRatio
  annualizedInstallment: number   // Schedule AI Line 23: max(0, Line 21 - prior installments)
  regularInstallmentCap: number   // Schedule AI Line 26: regular installment + carryover
  requiredInstallment: number     // Schedule AI Line 27: min(Line 23, Line 26)
  isCappedBySafeHarbor: boolean   // true if Line 26 < Line 23
  cumulativeTarget: number        // Cumulative sum of Line 27 through this period
  withholdingDeemedPaid: number   // Cumulative withholding through this period
  requiredPayment: number         // Net estimated tax payment required for this period
}

export interface PriorYearSafeHarborQuarter {
  quarter: 'Q1' | 'Q2' | 'Q3' | 'Q4'
  dueDate: string
  quarterlyTarget: number    // 25% of annualTarget
  cumulativeTarget: number   // 25%, 50%, 75%, 100% of annualTarget
  withholdingApplied: number // cumulative withholding through this quarter
  requiredPayment: number    // net estimated payment needed this quarter
}

export interface PriorYearSafeHarborSchedule {
  rate: number                  // 1.0 (100%) or 1.1 (110%)
  annualTarget: number          // priorYearTax * rate
  quarterlyTarget: number       // annualTarget / 4
  totalRequiredPayments: number // sum of Q1-Q4 net required payments
  quarters: PriorYearSafeHarborQuarter[]
}

/**
 * Calculates a 4-quarter equal-installment safe harbor payment schedule
 * (e.g., 90% of current-year tax, or 100%/110% of prior-year total tax),
 * net of cumulative quarterly withholding.
 */
export function calculateSafeHarborPaymentSchedule(
  baseTax: number,
  rate: number,
  withholdingQuarterly: QuarterlyData
): PriorYearSafeHarborSchedule {
  const safeBaseTax = Math.max(0, baseTax)
  const annualTarget = safeBaseTax * rate
  const quarterlyTarget = annualTarget / 4

  const quarterMeta: Array<{ quarter: 'Q1' | 'Q2' | 'Q3' | 'Q4'; dueDate: string; key: keyof QuarterlyData }> = [
    { quarter: 'Q1', dueDate: 'Apr 15', key: 'q1' },
    { quarter: 'Q2', dueDate: 'Jun 15', key: 'q2' },
    { quarter: 'Q3', dueDate: 'Sep 15', key: 'q3' },
    { quarter: 'Q4', dueDate: 'Jan 15', key: 'q4' },
  ]

  let cumulativeWithholding = 0
  let priorRequiredPayments = 0
  const quarters: PriorYearSafeHarborQuarter[] = []

  for (let i = 0; i < 4; i++) {
    const meta = quarterMeta[i]
    cumulativeWithholding += withholdingQuarterly[meta.key] || 0
    const cumulativeTarget = quarterlyTarget * (i + 1)
    const neededTotal = Math.max(0, cumulativeTarget - cumulativeWithholding)
    const requiredPayment = Math.max(0, neededTotal - priorRequiredPayments)
    priorRequiredPayments += requiredPayment

    quarters.push({
      quarter: meta.quarter,
      dueDate: meta.dueDate,
      quarterlyTarget,
      cumulativeTarget,
      withholdingApplied: cumulativeWithholding,
      requiredPayment,
    })
  }

  return {
    rate,
    annualTarget,
    quarterlyTarget,
    totalRequiredPayments: priorRequiredPayments,
    quarters,
  }
}

export const calculatePriorYearSafeHarborSchedule = calculateSafeHarborPaymentSchedule

/**
 * Computes the IRS Form 2210 Part I Required Annual Payment (Line 9):
 * the smaller of 90% of current-year tax or 100%/110% of prior-year total tax.
 */
export function calculateSafeHarborSummary(
  currentYearTax: number,
  priorYearTax: number = 0,
  priorYearSafeHarborRate: number = 1.1
): SafeHarborSummary {
  const safeCurrentYearTax = Math.max(0, currentYearTax)
  const currentYearSafeHarbor = safeCurrentYearTax * 0.90
  const hasPriorYearTax = priorYearTax > 0
  const priorYearSafeHarbor = hasPriorYearTax ? priorYearTax * priorYearSafeHarborRate : null
  const requiredAnnualPayment =
    priorYearSafeHarbor !== null
      ? Math.min(currentYearSafeHarbor, priorYearSafeHarbor)
      : currentYearSafeHarbor

  return {
    currentYearTax: safeCurrentYearTax,
    currentYearSafeHarbor,
    priorYearTax: hasPriorYearTax ? priorYearTax : 0,
    priorYearSafeHarborRate,
    priorYearSafeHarbor,
    requiredAnnualPayment,
    regularQuarterlyInstallment: requiredAnnualPayment / 4,
    isPriorYearCapBinding:
      priorYearSafeHarbor !== null && priorYearSafeHarbor < currentYearSafeHarbor,
  }
}

/**
 * Calculates the required estimated tax payments for each period using the
 * IRS Form 2210 Annualized Income Installment Method (Schedule AI),
 * capped by the Form 2210 Line 9 Required Annual Payment (lesser of 90% of
 * current-year tax or 100%/110% of prior-year total tax).
 */
export function calculateScheduleAI(
  store: UserInputStore,
  options?: ScheduleAIOptions
): ScheduleAICalculationResult[] {
  const results: ScheduleAICalculationResult[] = []
  const taxYear = store.taxYear || '2026'

  const priorYearTax = options?.priorYearTax ?? store.priorYearTax ?? 0
  const priorYearSafeHarborRate =
    options?.priorYearSafeHarborRate ?? store.priorYearSafeHarborRate ?? 1.1

  const currentYearTax = TaxFormFactory.createForm1040(taxYear, store).tax
  const safeHarbor = calculateSafeHarborSummary(
    currentYearTax,
    priorYearTax,
    priorYearSafeHarborRate
  )

  let priorInstallmentsSum = 0 // Schedule AI Line 22 (sum of prior periods' Line 27)
  let priorCarryover = 0       // Schedule AI Line 25 (prev Line 26 - prev Line 27)
  let priorRequiredPayments = 0

  const totalQuarterlyW2 =
    store.w2IncomeQuarterly.q1 +
    store.w2IncomeQuarterly.q2 +
    store.w2IncomeQuarterly.q3 +
    store.w2IncomeQuarterly.q4

  const totalQuarterlyBusinessProfit =
    store.businessProfitQuarterly.q1 +
    store.businessProfitQuarterly.q2 +
    store.businessProfitQuarterly.q3 +
    store.businessProfitQuarterly.q4

  const totalQuarterlyWithholding =
    store.withholdingQuarterly.q1 +
    store.withholdingQuarterly.q2 +
    store.withholdingQuarterly.q3 +
    store.withholdingQuarterly.q4

  // Clone base data to avoid mutating original store during serialization
  const baseData = store.serialize()

  for (let i = 0; i < 4; i++) {
    const period = PERIODS[i]
    const installmentRatio = INSTALLMENT_RATIOS[i]

    // 1. Calculate Period Income (3mo, 5mo, 8mo, 12mo)

    // W2:
    let periodW2 = 0
    if (i === 0) periodW2 = store.w2IncomeQuarterly.q1
    else if (i === 1) periodW2 = store.w2IncomeQuarterly.q1 + (store.w2IncomeQuarterly.q2 * 2 / 3)
    else if (i === 2) periodW2 = store.w2IncomeQuarterly.q1 + store.w2IncomeQuarterly.q2 + (store.w2IncomeQuarterly.q3 * 2 / 3)
    else periodW2 = totalQuarterlyW2

    // Business Profit:
    let periodBusinessProfit = 0
    if (i === 0) periodBusinessProfit = store.businessProfitQuarterly.q1
    else if (i === 1) periodBusinessProfit = store.businessProfitQuarterly.q1 + (store.businessProfitQuarterly.q2 * 2 / 3)
    else if (i === 2) periodBusinessProfit = store.businessProfitQuarterly.q1 + store.businessProfitQuarterly.q2 + (store.businessProfitQuarterly.q3 * 2 / 3)
    else periodBusinessProfit = totalQuarterlyBusinessProfit

    // Cumulative withholding applied through each quarterly installment due date
    let periodWithholding = 0
    if (i === 0) periodWithholding = store.withholdingQuarterly.q1
    else if (i === 1) periodWithholding = store.withholdingQuarterly.q1 + store.withholdingQuarterly.q2
    else if (i === 2) periodWithholding = store.withholdingQuarterly.q1 + store.withholdingQuarterly.q2 + store.withholdingQuarterly.q3
    else periodWithholding = totalQuarterlyWithholding

    // Investment Income:
    const getPeriodAmount = (qData: { q1: number; q2: number; q3: number; q4: number }) => {
      if (i === 0) return qData.q1
      if (i === 1) return qData.q1 + (qData.q2 * 2 / 3)
      if (i === 2) return qData.q1 + qData.q2 + (qData.q3 * 2 / 3)
      return qData.q1 + qData.q2 + qData.q3 + qData.q4
    }

    const periodTaxableInterest = getPeriodAmount(store.investmentIncome.taxableInterest)
    const periodQualifiedDividends = getPeriodAmount(store.investmentIncome.qualifiedDividends)
    const periodNonQualifiedDividends = getPeriodAmount(store.investmentIncome.nonQualifiedDividends)
    const periodLTG = getPeriodAmount(store.investmentIncome.longTermCapitalGains)
    const periodSTG = getPeriodAmount(store.investmentIncome.shortTermCapitalGains)
    const periodInvestment = periodTaxableInterest + periodQualifiedDividends + periodNonQualifiedDividends + periodLTG + periodSTG

    // Options:
    const periodOptions = store.optionExercises.filter(opt => {
      const parts = opt.date.split('-')
      if (parts.length < 2) return false
      const month = parseInt(parts[1], 10)
      if (isNaN(month)) return false
      if (i === 0) return month <= 3
      if (i === 1) return month <= 5
      if (i === 2) return month <= 8
      return true
    }).reduce((sum, opt) => sum + opt.amount, 0)

    // Roth Conversions:
    const periodRothConversions = (store.rothConversions || []).filter(conv => {
      const parts = conv.date.split('-')
      if (parts.length < 2) return false
      const month = parseInt(parts[1], 10)
      if (isNaN(month)) return false
      if (i === 0) return month <= 3
      if (i === 1) return month <= 5
      if (i === 2) return month <= 8
      return true
    }).reduce((sum, conv) => sum + conv.amount, 0)

    const totalPeriodIncome = periodW2 + periodBusinessProfit + periodInvestment + periodOptions + periodRothConversions

    // 2. Annualize
    const factor = period.factor
    const annualizedW2 = periodW2 * factor
    const annualizedBusinessProfit = periodBusinessProfit * factor
    const annualizedOptions = periodOptions * factor
    const annualizedRothConversions = periodRothConversions * factor

    // Create Mock Store
    const mockStore = new UserInputStore(undefined, taxYear)

    // Copy Deductions & Credits (Assumed annual)
    mockStore.hsaContribution = baseData.hsaContribution
    mockStore._401kContribution = baseData._401kContribution
    mockStore._403bContribution = baseData._403bContribution
    mockStore.propertyTaxes = baseData.propertyTaxes
    mockStore.foreignTaxCredit = baseData.foreignTaxCredit
    mockStore.qualifiedEducationExpenses = baseData.qualifiedEducationExpenses ?? 0

    // Set Annualized Income
    mockStore.w2Income = []
    mockStore.addW2Income('Annualized W2', annualizedW2)

    mockStore.businessIncome = []
    if (annualizedBusinessProfit !== 0) {
      mockStore.addBusinessIncome('Annualized Business', annualizedBusinessProfit, 0)
    }

    mockStore.optionExercises = []
    if (annualizedOptions > 0) {
      mockStore.addOptionExercise(`${taxYear}-12-31`, annualizedOptions)
    }

    mockStore.rothConversions = []
    if (annualizedRothConversions > 0) {
      mockStore.addRothConversion('Annualized Conversion', annualizedRothConversions, `${taxYear}-12-31`)
    }

    // Set Annualized Investment Income
    mockStore.investmentIncome.taxableInterest.q1 = periodTaxableInterest * factor
    mockStore.investmentIncome.taxFreeInterest.q1 = getPeriodAmount(store.investmentIncome.taxFreeInterest) * factor
    mockStore.investmentIncome.qualifiedDividends.q1 = periodQualifiedDividends * factor
    mockStore.investmentIncome.nonQualifiedDividends.q1 = periodNonQualifiedDividends * factor
    mockStore.investmentIncome.longTermCapitalGains.q1 = periodLTG * factor
    mockStore.investmentIncome.shortTermCapitalGains.q1 = periodSTG * factor

    // Calculate Tax (Schedule AI Line 19)
    const form1040 = TaxFormFactory.createForm1040(taxYear, mockStore)
    const annualizedTax = form1040.tax
    const annualizedAGI = form1040.getAgi()

    // 3. Calculate Required Installment (Schedule AI Lines 20-27)
    // Line 21: Line 19 * Line 20 (already accounts for 90% safe harbor)
    const annualizedCumulativeTax = annualizedTax * installmentRatio
    // Line 23: Line 21 - Line 22 (sum of prior periods' Line 27)
    const annualizedInstallment = Math.max(0, annualizedCumulativeTax - priorInstallmentsSum)
    // Line 26: Line 24 (25% of Required Annual Payment) + Line 25 (carryover)
    const regularInstallmentCap = safeHarbor.regularQuarterlyInstallment + priorCarryover
    // Line 27: smaller of Line 23 or Line 26
    const requiredInstallment = Math.min(annualizedInstallment, regularInstallmentCap)
    const isCappedBySafeHarbor = annualizedInstallment > regularInstallmentCap + 0.01

    const cumulativeTarget = priorInstallmentsSum + requiredInstallment

    const withholdingDeemedPaid = periodWithholding
    const neededTotal = Math.max(0, cumulativeTarget - withholdingDeemedPaid)
    const requiredPayment = Math.max(0, neededTotal - priorRequiredPayments)

    const annualizedGross = totalPeriodIncome * factor

    results.push({
      periodName: period.name,
      periodW2,
      periodBusinessProfit,
      periodInvestment,
      periodOptions,
      periodRothConversions,
      totalPeriodIncome,
      annualizationFactor: factor,
      annualizedGross,
      annualizedAGI,
      annualizedTax,
      annualizedCumulativeTax,
      annualizedInstallment,
      regularInstallmentCap,
      requiredInstallment,
      isCappedBySafeHarbor,
      cumulativeTarget,
      withholdingDeemedPaid,
      requiredPayment,
    })

    // Advance carryovers for next period
    priorCarryover = Math.max(0, regularInstallmentCap - requiredInstallment)
    priorInstallmentsSum = cumulativeTarget
    priorRequiredPayments += requiredPayment
  }

  return results
}
