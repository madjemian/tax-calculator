import { TaxForm } from './TaxForm'

export interface CreditProvider {
  getForeignTaxCredit(): number
  getEducationCredit?(): number
}

// https://www.irs.gov/pub/irs-pdf/f1040s3.pdf
export class Schedule3 extends TaxForm {
  private creditProvider: CreditProvider

  constructor(creditProvider: CreditProvider) {
    super()
    this.creditProvider = creditProvider

    this.calculations = {
      line1: () => this.creditProvider.getForeignTaxCredit(), // Foreign tax credit
      line3: () => this.creditProvider.getEducationCredit?.() ?? 0, // Education credits from Form 8863 line 19
      line8: () => this.calculations.line1() + this.calculations.line3(), // Total nonrefundable credits
    }
  }

  get foreignTaxCredit(): number {
    return this.calculations.line1()
  }

  get educationCredit(): number {
    return this.calculations.line3()
  }

  get nonRefundableCredits(): number {
    return this.calculations.line8()
  }
}