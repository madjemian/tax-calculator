import { makeAutoObservable } from 'mobx';
import { UserInputStore } from './UserInputStore';
import { Form1040 } from '../taxforms/1040';
import { CaliforniaTax } from '../taxforms/CaliforniaTax';
import { TaxFormFactory } from '../taxforms/TaxFormFactory';
import { DEFAULT_TAX_YEAR, SUPPORTED_TAX_YEARS } from '../config/taxYears';

export class AppStore {
  selectedYear: string
  private userStores: Map<string, UserInputStore> = new Map()

  constructor(userInputStore?: UserInputStore, initialYear: string = DEFAULT_TAX_YEAR) {
    this.selectedYear = initialYear
    if (userInputStore) {
      userInputStore.setTaxYear(initialYear)
      this.userStores.set(initialYear, userInputStore)
    }
    makeAutoObservable(this)
  }

  // Active UserInputStore for the selected tax year
  get currentUserInputStore(): UserInputStore {
    let store = this.userStores.get(this.selectedYear)
    if (!store) {
      store = new UserInputStore(undefined, this.selectedYear)
      this.userStores.set(this.selectedYear, store)
    }
    return store
  }

  // Backward compatibility getter
  get userInputStore(): UserInputStore {
    return this.currentUserInputStore
  }

  // Access specific year's store
  getUserInputStore(year: string): UserInputStore {
    let store = this.userStores.get(year)
    if (!store) {
      store = new UserInputStore(undefined, year)
      this.userStores.set(year, store)
    }
    return store
  }

  // Register an initialized store for a specific year
  registerUserInputStore(year: string, store: UserInputStore) {
    store.setTaxYear(year)
    this.userStores.set(year, store)
  }

  setTaxYear(year: string) {
    this.selectedYear = year
  }

  rolloverFromPriorYear(fromYear: string = '2026', keepAmounts: boolean = false) {
    const priorStore = this.getUserInputStore(fromYear)
    const currentStore = this.currentUserInputStore
    currentStore.rolloverFrom(priorStore, keepAmounts)
    if (!keepAmounts) {
      const priorForm = TaxFormFactory.createForm1040(fromYear, priorStore)
      currentStore.setPriorYearTax(priorForm.tax)
      currentStore.setPriorYearSafeHarborRate(priorForm.getAgi() > 150000 ? 1.1 : 1.0)
    }
  }

  get priorYearSummary(): { year: string; tax: number; agi: number; suggestedRate: number } | null {
    const priorYear = String(parseInt(this.selectedYear, 10) - 1)
    if (!(SUPPORTED_TAX_YEARS as readonly string[]).includes(priorYear)) {
      return null
    }
    const priorStore = this.getUserInputStore(priorYear)
    const priorForm = TaxFormFactory.createForm1040(priorYear, priorStore)
    const agi = Math.round(priorForm.getAgi())
    return {
      year: priorYear,
      tax: priorForm.tax,
      agi,
      suggestedRate: agi > 150000 ? 1.1 : 1.0,
    }
  }

  get form1040(): Form1040 {
    return TaxFormFactory.createForm1040(this.selectedYear, this.currentUserInputStore)
  }

  get californiaTax(): CaliforniaTax {
    return TaxFormFactory.createCaliforniaTax(this.selectedYear, this.currentUserInputStore)
  }

  get tax(): number {
    return this.form1040.tax
  }

  get selfEmploymentTax(): number {
    return this.form1040.selfEmploymentTax
  }

  get payments(): number {
    return this.form1040.payments
  }

  get refund(): number {
    // if negative, return 0
    return this.form1040.refund
  }

  get owed(): number {
    // if negative, return 0
    return this.form1040.owed
  }

  get totalIncome(): number {
    return this.userInputStore.totalRealIncome
  }

  get agi(): number {
    return Math.round(this.form1040.getAgi())
  }

  get magi(): number {
    return Math.round(this.form1040.getModifiedAGI())
  }

  get federalPreTaxDeductions(): number {
    return Math.round(this.userInputStore.totalDeductions)
  }

  get federalDeduction(): number {
    return Math.round(this.form1040.getDeduction())
  }

  get nonRefundableCredits(): number {
    return Math.round(this.form1040.nonRefundableCredits)
  }

  get lifetimeLearningCredit(): number {
    return Math.round(this.form1040.lifetimeLearningCredit)
  }

  get tentativeLifetimeLearningCredit(): number {
    return Math.round(this.form1040.tentativeLifetimeLearningCredit)
  }

  get educationCreditPhaseoutRatio(): number {
    return this.form1040.educationCreditPhaseoutRatio
  }

  get caPreTaxDeductions(): number {
    return Math.round(this.userInputStore.totalCAPreTaxDeductions)
  }

  get caDeduction(): number {
    return Math.round(this.userInputStore.totalCADeductions)
  }

  get effectiveTaxRate(): number {
    // Effective tax rate = total tax / total income
    const rate = this.tax / this.totalIncome
    return isNaN(rate) ? 0 : rate
  }

  // California tax calculations
  get caTaxableIncome(): number {
    return Math.round(this.californiaTax.fullTaxableIncome)
  }

  get caTaxableAmount(): number {
    return Math.round(this.californiaTax.caTaxableAmount)
  }

  get caRatio(): number {
    return this.californiaTax.caRatio
  }

  get caFullTax(): number {
    return Math.round(this.californiaTax.calculateFullCATax())
  }

  get caActualTax(): number {
    return Math.round(this.californiaTax.calculateActualCATax())
  }

  get marginalTaxBracket(): { rate: number, remaining: number } {
    return this.form1040.marginalTaxBracket
  }
}