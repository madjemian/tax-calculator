import { TaxForm } from './TaxForm'
import type { EducationCreditConfig } from '../config/taxYears/types'

export interface EducationCreditProvider {
  getQualifiedEducationExpenses(): number
  getModifiedAGI(): number
  getTaxBeforeCredits(): number
  getOtherNonRefundableCredits(): number
  getEducationCreditConfig?(): EducationCreditConfig
}

// https://www.irs.gov/pub/irs-pdf/f8863.pdf
export class Form8863 extends TaxForm {
  private provider: EducationCreditProvider

  constructor(provider: EducationCreditProvider) {
    super()
    this.provider = provider

    const defaultConfig: EducationCreditConfig = {
      maxQualifiedExpenses: 10000,
      creditRate: 0.20,
      phaseoutStart: 160000,
      phaseoutEnd: 180000,
    }

    this.calculations = {
      // Part II: Lifetime Learning Credit
      // Line 10: Qualified education expenses (max $10,000)
      line10: () => {
        const config = this.provider.getEducationCreditConfig?.() ?? defaultConfig
        return Math.min(Math.max(0, this.provider.getQualifiedEducationExpenses()), config.maxQualifiedExpenses)
      },
      // Line 11: Tentative credit (20% of line 10)
      line11: () => {
        const config = this.provider.getEducationCreditConfig?.() ?? defaultConfig
        return this.calculations.line10() * config.creditRate
      },
      // Line 12: Modified Adjusted Gross Income
      line12: () => this.provider.getModifiedAGI(),
      // Line 13: Phaseout ceiling (e.g. $180,000 for MFJ)
      line13: () => {
        const config = this.provider.getEducationCreditConfig?.() ?? defaultConfig
        return config.phaseoutEnd
      },
      // Line 14: Subtract Line 12 from Line 13 (if <= 0, credit is 0)
      line14: () => Math.max(0, this.calculations.line13() - this.calculations.line12()),
      // Line 15: Phaseout range (e.g. $20,000 for MFJ)
      line15: () => {
        const config = this.provider.getEducationCreditConfig?.() ?? defaultConfig
        return Math.max(1, config.phaseoutEnd - config.phaseoutStart)
      },
      // Line 16: Phaseout multiplier (capped at 1.0)
      line16: () => Math.min(1.0, this.calculations.line14() / this.calculations.line15()),
      // Line 17: Multiply Line 11 by Line 16 (tentative credit after phaseout)
      line17: () => this.calculations.line11() * this.calculations.line16(),
      // Line 18: Tax liability ceiling (tax before credits minus other nonrefundable credits)
      line18: () => Math.max(0, this.provider.getTaxBeforeCredits() - this.provider.getOtherNonRefundableCredits()),
      // Line 19: Nonrefundable Lifetime Learning Credit (lesser of line 17 or line 18)
      line19: () => Math.min(this.calculations.line17(), this.calculations.line18()),
    }
  }

  lifetimeLearningCredit(): number {
    return this.calculations.line19()
  }

  // Credit earned after MAGI phaseout, prior to tax liability limitation
  tentativeCredit(): number {
    return this.calculations.line17()
  }

  // 1.0 = 100% allowed (below phaseout), 0 = completely phased out
  phaseoutRatio(): number {
    return this.calculations.line16()
  }
}
