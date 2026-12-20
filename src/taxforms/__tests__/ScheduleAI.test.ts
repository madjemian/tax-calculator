import { UserInputStore } from '../../stores/UserInputStore'
import {
  calculateScheduleAI,
  calculateSafeHarborSummary,
  calculatePriorYearSafeHarborSchedule,
} from '../ScheduleAI'

describe('calculatePriorYearSafeHarborSchedule', () => {
  it('computes 4 equal quarterly payments at 100% and 110% with zero withholding', () => {
    const noWh = { q1: 0, q2: 0, q3: 0, q4: 0 }

    const s100 = calculatePriorYearSafeHarborSchedule(20000, 1.0, noWh)
    expect(s100.annualTarget).toBeCloseTo(20000, 2)
    expect(s100.quarterlyTarget).toBeCloseTo(5000, 2)
    expect(s100.quarters.map((q) => q.requiredPayment)).toEqual([5000, 5000, 5000, 5000])
    expect(s100.totalRequiredPayments).toBeCloseTo(20000, 2)

    const s110 = calculatePriorYearSafeHarborSchedule(20000, 1.1, noWh)
    expect(s110.annualTarget).toBeCloseTo(22000, 2)
    expect(s110.quarterlyTarget).toBeCloseTo(5500, 2)
    expect(s110.quarters.map((q) => q.requiredPayment)).toEqual([5500, 5500, 5500, 5500])
    expect(s110.totalRequiredPayments).toBeCloseTo(22000, 2)
  })

  it('carries Q1 withholding surplus forward across subsequent quarters', () => {
    // $10,000 all withheld in Q1; prior-year tax $20,000 at 110% = $22,000 ($5,500/qtr)
    const q1OnlyWh = { q1: 10000, q2: 0, q3: 0, q4: 0 }
    const s110 = calculatePriorYearSafeHarborSchedule(20000, 1.1, q1OnlyWh)

    // Q1: 5500 - 10000 = 0
    // Q2: 11000 - 10000 = 1000
    // Q3: 16500 - 10000 - 1000 = 5500
    // Q4: 22000 - 10000 - 6500 = 5500
    expect(s110.quarters.map((q) => q.requiredPayment)).toEqual([0, 1000, 5500, 5500])
    expect(s110.totalRequiredPayments).toBeCloseTo(12000, 2)
  })
})

describe('calculateSafeHarborSummary', () => {
  it('uses 90% of current-year tax when prior-year tax is not set', () => {
    const summary = calculateSafeHarborSummary(20000, 0, 1.1)
    expect(summary.currentYearSafeHarbor).toBeCloseTo(18000, 2)
    expect(summary.priorYearSafeHarbor).toBeNull()
    expect(summary.requiredAnnualPayment).toBeCloseTo(18000, 2)
    expect(summary.regularQuarterlyInstallment).toBeCloseTo(4500, 2)
    expect(summary.isPriorYearCapBinding).toBe(false)
  })

  it('caps Required Annual Payment at 100% of prior-year tax when lower than 90% of current year', () => {
    const summary = calculateSafeHarborSummary(40000, 10000, 1.0)
    expect(summary.currentYearSafeHarbor).toBeCloseTo(36000, 2)
    expect(summary.priorYearSafeHarbor).toBeCloseTo(10000, 2)
    expect(summary.requiredAnnualPayment).toBeCloseTo(10000, 2)
    expect(summary.regularQuarterlyInstallment).toBeCloseTo(2500, 2)
    expect(summary.isPriorYearCapBinding).toBe(true)
  })

  it('caps Required Annual Payment at 110% of prior-year tax when lower than 90% of current year', () => {
    const summary = calculateSafeHarborSummary(40000, 10000, 1.1)
    expect(summary.priorYearSafeHarbor).toBeCloseTo(11000, 2)
    expect(summary.requiredAnnualPayment).toBeCloseTo(11000, 2)
    expect(summary.regularQuarterlyInstallment).toBeCloseTo(2750, 2)
    expect(summary.isPriorYearCapBinding).toBe(true)
  })

  it('uses 90% of current-year tax when prior-year safe harbor is higher', () => {
    const summary = calculateSafeHarborSummary(10000, 50000, 1.1)
    expect(summary.currentYearSafeHarbor).toBeCloseTo(9000, 2)
    expect(summary.priorYearSafeHarbor).toBeCloseTo(55000, 2)
    expect(summary.requiredAnnualPayment).toBeCloseTo(9000, 2)
    expect(summary.isPriorYearCapBinding).toBe(false)
  })
})

describe('calculateScheduleAI', () => {
  let store: UserInputStore

  beforeEach(() => {
    store = new UserInputStore()
    // Clear initial W2 entries added by default constructor for pure test control
    store.w2Income = []
  })

  it('should return zero required payments if there is no income', () => {
    const results = calculateScheduleAI(store)
    expect(results).toHaveLength(4)
    results.forEach((row) => {
      expect(row.requiredPayment).toBe(0)
    })
  })

  it('should apply the 90% rule exactly once (22.5%, 45%, 67.5%, 90%) without doubling it', () => {
    // 2026: $120,000 W2 -> taxable = $87,800 -> tax = $2,480 + ($87,800 - $24,800) * 0.12 = $10,040
    store.addW2Income('Matt', 120000, 0)

    const results = calculateScheduleAI(store)
    expect(results).toHaveLength(4)

    expect(results[0].annualizedTax).toBe(10040)
    expect(results[0].cumulativeTarget).toBeCloseTo(10040 * 0.225, 2) // $2,259
    expect(results[1].cumulativeTarget).toBeCloseTo(10040 * 0.45, 2)  // $4,518
    expect(results[2].cumulativeTarget).toBeCloseTo(10040 * 0.675, 2) // $6,777
    expect(results[3].cumulativeTarget).toBeCloseTo(10040 * 0.90, 2)  // $9,036 (NOT 81% = $8,132.40)

    // Symmetrical quarterly payments of $2,259 each
    results.forEach((row) => {
      expect(row.requiredPayment).toBeCloseTo(2259, 2)
    })
  })

  it('should calculate symmetrical quarterly payments for even W2 income and partial withholding', () => {
    // 2026 tax = $10,040, 90% = $9,036 ($2,259/qtr). Withholding = $4,000 ($1,000/qtr).
    store.addW2Income('Matt', 120000, 4000)

    const results = calculateScheduleAI(store)
    expect(results).toHaveLength(4)

    results.forEach((row) => {
      expect(row.totalPeriodIncome).toBeGreaterThan(0)
      expect(row.requiredPayment).toBeCloseTo(1259, 2)
    })
  })

  it('should require zero estimated payments when even withholding exceeds 90% of tax', () => {
    // 2026 tax = $10,040, 90% = $9,036. Withholding = $10,000 ($2,500/qtr > $2,259/qtr).
    store.addW2Income('Matt', 120000, 10000)

    const results = calculateScheduleAI(store)
    results.forEach((row) => {
      expect(row.requiredPayment).toBe(0)
    })
  })

  it('should defer required payments if income is only received in Q4', () => {
    store.addW2Income('Matt', 100000)
    store.updateW2IncomeQuarterly('q1', 0)
    store.updateW2IncomeQuarterly('q2', 0)
    store.updateW2IncomeQuarterly('q3', 0)
    store.updateW2IncomeQuarterly('q4', 100000)

    const results = calculateScheduleAI(store)

    // Q1, Q2, Q3 should have zero required payment since there was no period income
    expect(results[0].requiredPayment).toBe(0)
    expect(results[1].requiredPayment).toBe(0)
    expect(results[2].requiredPayment).toBe(0)

    // Q4 should equal 90% of $7,640 = $6,876
    expect(results[3].requiredPayment).toBeCloseTo(7640 * 0.90, 2)
  })

  it('should cap installments at 100% or 110% of prior-year total tax when lower than 90% of current-year tax', () => {
    // 2026: $120,000 W2 -> current-year tax = $10,040 (90% = $9,036)
    store.addW2Income('Matt', 120000, 0)

    // 100% of $5,000 prior-year tax = $5,000 ($1,250/qtr)
    const results100 = calculateScheduleAI(store, {
      priorYearTax: 5000,
      priorYearSafeHarborRate: 1.0,
    })
    expect(results100[0].cumulativeTarget).toBeCloseTo(1250, 2)
    expect(results100[1].cumulativeTarget).toBeCloseTo(2500, 2)
    expect(results100[2].cumulativeTarget).toBeCloseTo(3750, 2)
    expect(results100[3].cumulativeTarget).toBeCloseTo(5000, 2)
    expect(results100[0].isCappedBySafeHarbor).toBe(true)

    // 110% of $5,000 prior-year tax = $5,500 ($1,375/qtr)
    const results110 = calculateScheduleAI(store, {
      priorYearTax: 5000,
      priorYearSafeHarborRate: 1.1,
    })
    expect(results110[0].cumulativeTarget).toBeCloseTo(1375, 2)
    expect(results110[1].cumulativeTarget).toBeCloseTo(2750, 2)
    expect(results110[2].cumulativeTarget).toBeCloseTo(4125, 2)
    expect(results110[3].cumulativeTarget).toBeCloseTo(5500, 2)
    expect(results110[0].isCappedBySafeHarbor).toBe(true)
  })

  it('should not increase required payments when prior-year safe harbor exceeds 90% of current-year tax', () => {
    // Current-year tax = $10,040 (90% = $9,036); prior-year tax = $50,000 (110% = $55,000)
    store.addW2Income('Matt', 120000, 0)
    store.setPriorYearTax(50000)
    store.setPriorYearSafeHarborRate(1.1)

    const results = calculateScheduleAI(store)
    expect(results[3].cumulativeTarget).toBeCloseTo(10040 * 0.90, 2)
  })

  it('should combine Q4-loaded income deferral with prior-year safe harbor cap via Line 25 carryover', () => {
    // All $120,000 earned in Q4 -> current-year tax = $10,040 (90% = $9,036)
    // Prior-year tax = $5,000 at 110% = $5,500
    store.addW2Income('Matt', 120000, 0)
    store.updateW2IncomeQuarterly('q1', 0)
    store.updateW2IncomeQuarterly('q2', 0)
    store.updateW2IncomeQuarterly('q3', 0)
    store.updateW2IncomeQuarterly('q4', 120000)
    store.setPriorYearTax(5000)
    store.setPriorYearSafeHarborRate(1.1)

    const results = calculateScheduleAI(store)

    // Q1-Q3 owe $0 (no income yet)
    expect(results[0].requiredPayment).toBe(0)
    expect(results[1].requiredPayment).toBe(0)
    expect(results[2].requiredPayment).toBe(0)

    // Q4 is capped at the $5,500 prior-year safe harbor (carried over from Q1-Q3), not $9,036
    expect(results[3].cumulativeTarget).toBeCloseTo(5500, 2)
    expect(results[3].requiredPayment).toBeCloseTo(5500, 2)
    expect(results[3].isCappedBySafeHarbor).toBe(true)
  })

  it('should cap Q1 spike installment at 25% of Required Annual Payment (Schedule AI Line 24/27)', () => {
    // Single $100,000 option exercise in Feb -> full-year tax = $7,640 (90% = $6,876, 25% = $1,719)
    // Without Line 24/27 capping, Q1 annualizes to $400,000 (~$75k tax * 22.5% = ~$17k!)
    store.addOptionExercise('2026-02-15', 100000, 0)

    const results = calculateScheduleAI(store)
    expect(results[0].requiredInstallment).toBeCloseTo(7640 * 0.90 / 4, 2) // $1,719
    expect(results[0].isCappedBySafeHarbor).toBe(true)
    expect(results[3].cumulativeTarget).toBeCloseTo(7640 * 0.90, 2) // $6,876
  })

  it('should recognize Roth conversion in the quarter it occurs', () => {
    store.addRothConversion('Fidelity Rollover', 60000, '2026-05-15')
    const results = calculateScheduleAI(store)

    // Period 1 (Jan-Mar): 0 conversion
    expect(results[0].periodRothConversions).toBe(0)
    expect(results[0].requiredPayment).toBe(0)

    // Period 2 (Jan-May): includes May conversion
    expect(results[1].periodRothConversions).toBe(60000)
    expect(results[1].requiredPayment).toBeGreaterThan(0)

    // Period 3 & 4 also include the conversion
    expect(results[2].periodRothConversions).toBe(60000)
    expect(results[3].periodRothConversions).toBe(60000)
  })
})
