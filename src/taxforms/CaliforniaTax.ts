import type { UserInputStore } from '../stores/UserInputStore'
import { CONFIG_2026, type CaliforniaTaxConfig } from '../config/taxYears'

// California standard deduction for tax year 2026 (kept for backwards compatibility)
export const CA_STANDARD_DEDUCTION = CONFIG_2026.california.standardDeduction
export const CA_TAX_BRACKETS = CONFIG_2026.california.brackets

export class CaliforniaTax {
  protected store: UserInputStore
  protected config: CaliforniaTaxConfig

  constructor(store: UserInputStore, config: CaliforniaTaxConfig = CONFIG_2026.california) {
    this.store = store
    this.config = config
  }

  // Calculate CA tax on the full taxable income (worldwide taxable income)
  calculateFullCATax(): number {
    const taxableIncome = Math.max(this.store.totalCACalculationBase, 0)
    return this.calculateTaxFromBrackets(taxableIncome)
  }

  // Apply the weighted ratio to get actual CA tax owed
  calculateActualCATax(): number {
    const fullTax = this.calculateFullCATax()
    const ratio = this.store.caTaxableRatio
    return fullTax * ratio
  }

  private calculateTaxFromBrackets(income: number): number {
    if (income <= 0) return 0

    for (const bracket of this.config.brackets) {
      if (income <= bracket.max) {
        const taxableAtThisBracket = income - bracket.min
        return bracket.offset + (taxableAtThisBracket * bracket.rate)
      }
    }
    
    // Should never reach here due to infinity bracket, but fallback
    const topBracket = this.config.brackets[this.config.brackets.length - 1]
    const taxableAtTopBracket = income - topBracket.min
    return topBracket.offset + (taxableAtTopBracket * topBracket.rate)
  }

  // Debugging/display methods
  get fullTaxableIncome(): number {
    return Math.max(this.store.totalCACalculationBase, 0)
  }

  get caTaxableAmount(): number {
    return this.store.totalCATaxableIncome
  }

  get caRatio(): number {
    return this.store.caTaxableRatio
  }
}