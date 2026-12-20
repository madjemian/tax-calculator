import { UserInputStore } from '../../stores/UserInputStore'
import { AppStore } from '../../stores/AppStore'
import { TaxFormFactory } from '../TaxFormFactory'
import { Form1040_2026 } from '../Form1040_2026'
import { Form1040_2027 } from '../Form1040_2027'
import { CaliforniaTax_2026 } from '../CaliforniaTax_2026'
import { CaliforniaTax_2027 } from '../CaliforniaTax_2027'

describe('Multi-Year Tax Architecture', () => {
  describe('TaxFormFactory', () => {
    it('creates Form1040_2026 for tax year 2026 with 2026 parameters', () => {
      const store = new UserInputStore(undefined, '2026')
      const form = TaxFormFactory.createForm1040('2026', store)
      expect(form).toBeInstanceOf(Form1040_2026)
      expect(form.getStandardDeduction()).toBe(32200)
      expect(form.getSocialSecurityWageBase()).toBe(184500)
      expect(form.getZeroPercentCapGainsLimit()).toBe(98900)
      expect(form.getFifteenPercentCapGainsLimit()).toBe(613700)
    })

    it('creates Form1040_2027 for tax year 2027 with 2027 parameters', () => {
      const store = new UserInputStore(undefined, '2027')
      const form = TaxFormFactory.createForm1040('2027', store)
      expect(form).toBeInstanceOf(Form1040_2027)
      expect(form.getStandardDeduction()).toBe(33200)
      expect(form.getSocialSecurityWageBase()).toBe(192300)
      expect(form.getZeroPercentCapGainsLimit()).toBe(102100)
      expect(form.getFifteenPercentCapGainsLimit()).toBe(633600)
    })

    it('creates CaliforniaTax_2026 and CaliforniaTax_2027 with respective standard deductions', () => {
      const store2026 = new UserInputStore(undefined, '2026')
      const caTax2026 = TaxFormFactory.createCaliforniaTax('2026', store2026)
      expect(caTax2026).toBeInstanceOf(CaliforniaTax_2026)
      expect(store2026.caStandardDeduction).toBe(11400)

      const store2027 = new UserInputStore(undefined, '2027')
      const caTax2027 = TaxFormFactory.createCaliforniaTax('2027', store2027)
      expect(caTax2027).toBeInstanceOf(CaliforniaTax_2027)
      expect(store2027.caStandardDeduction).toBe(11700)
    })
  })

  describe('2026 vs 2027 Calculations Comparison', () => {
    it('produces lower federal tax in 2027 for the same $100k W2 income due to inflation adjustments', () => {
      const store2026 = new UserInputStore(undefined, '2026')
      store2026.w2Income = []
      store2026.addW2Income('Job', 100000)
      const form2026 = TaxFormFactory.createForm1040('2026', store2026)

      const store2027 = new UserInputStore(undefined, '2027')
      store2027.w2Income = []
      store2027.addW2Income('Job', 100000)
      const form2027 = TaxFormFactory.createForm1040('2027', store2027)

      // 2026: Taxable = 100000 - 32200 = 67800. Tax = 2480 + (67800 - 24800) * 0.12 = 7640
      expect(form2026.tax).toBe(7640)

      // 2027: Taxable = 100000 - 33200 = 66800. Tax = 2560 + (66800 - 25600) * 0.12 = 7504
      expect(form2027.tax).toBe(7504)
      expect(form2027.tax).toBeLessThan(form2026.tax)
    })

    it('produces lower CA tax in 2027 for the same $150k CA W2 income', () => {
      const store2026 = new UserInputStore(undefined, '2026')
      store2026.w2Income = []
      store2026.addW2Income('Job', 150000, 0, 365) // 100% in CA
      const caTax2026 = TaxFormFactory.createCaliforniaTax('2026', store2026)

      const store2027 = new UserInputStore(undefined, '2027')
      store2027.w2Income = []
      store2027.addW2Income('Job', 150000, 0, 365)
      const caTax2027 = TaxFormFactory.createCaliforniaTax('2027', store2027)

      expect(caTax2027.calculateActualCATax()).toBeLessThan(caTax2026.calculateActualCATax())
    })
  })

  describe('AppStore Multi-Year State Management', () => {
    it('isolates user inputs between 2026 and 2027', () => {
      const appStore = new AppStore(undefined, '2026')
      const store2026 = appStore.getUserInputStore('2026')
      const store2027 = appStore.getUserInputStore('2027')

      store2026.w2Income = []
      store2026.addW2Income('2026 Job', 120000)

      store2027.w2Income = []
      store2027.addW2Income('2027 New Job', 150000)

      // 2026 active
      appStore.setTaxYear('2026')
      expect(appStore.currentUserInputStore.w2Income[0].name).toBe('2026 Job')
      expect(appStore.currentUserInputStore.totalW2Income).toBe(120000)

      // Switch to 2027
      appStore.setTaxYear('2027')
      expect(appStore.currentUserInputStore.w2Income[0].name).toBe('2027 New Job')
      expect(appStore.currentUserInputStore.totalW2Income).toBe(150000)

      // Editing 2027 does not change 2026
      appStore.currentUserInputStore.addW2Income('Side Gig', 20000)
      expect(appStore.currentUserInputStore.totalW2Income).toBe(170000)
      expect(store2026.totalW2Income).toBe(120000)
    })

    it('switches tax calculation engine reactively when selectedYear changes', () => {
      const appStore = new AppStore(undefined, '2026')
      const store2026 = appStore.getUserInputStore('2026')
      store2026.w2Income = []
      store2026.addW2Income('Job', 100000)

      const store2027 = appStore.getUserInputStore('2027')
      store2027.w2Income = []
      store2027.addW2Income('Job', 100000)

      appStore.setTaxYear('2026')
      expect(appStore.tax).toBe(7640)

      appStore.setTaxYear('2027')
      expect(appStore.tax).toBe(7504)
    })

    it('rolls over structure and deduction settings from 2026 into 2027 with $0 starting income', () => {
      const appStore = new AppStore(undefined, '2026')
      const store2026 = appStore.getUserInputStore('2026')
      store2026.w2Income = []
      store2026.addW2Income('Primary Tech Corp', 180000, 25000, 180)
      store2026.addBusinessIncome('Consulting LLC', 50000, 10000)
      store2026.hsaContribution = 4150
      store2026._401kContribution = 23000
      store2026.propertyTaxes = 12000
      store2026.qualifiedEducationExpenses = 10000
      store2026.taxPaidQ1 = 3000

      appStore.setTaxYear('2027')
      appStore.rolloverFromPriorYear('2026', false)

      const store2027 = appStore.currentUserInputStore

      // W2 structure preserved with $0 amounts
      expect(store2027.w2Income.length).toBe(1)
      expect(store2027.w2Income[0].name).toBe('Primary Tech Corp')
      expect(store2027.w2Income[0].daysInCA).toBe(180)
      expect(store2027.w2Income[0].income).toBe(0)
      expect(store2027.w2Income[0].withholding).toBe(0)

      // Business structure preserved with $0 amounts
      expect(store2027.businessIncome.length).toBe(1)
      expect(store2027.businessIncome[0].name).toBe('Consulting LLC')
      expect(store2027.businessIncome[0].income).toBe(0)

      // Deductions and credits carry forward as baselines
      expect(store2027.hsaContribution).toBe(4150)
      expect(store2027._401kContribution).toBe(23000)
      expect(store2027.propertyTaxes).toBe(12000)
      expect(store2027.qualifiedEducationExpenses).toBe(10000)

      // Taxes paid reset
      expect(store2027.taxPaidQ1).toBe(0)

      // Prior-year safe harbor auto-populated from 2026 calculated tax & AGI (> $150k -> 110%)
      const form2026 = TaxFormFactory.createForm1040('2026', store2026)
      expect(store2027.priorYearTax).toBe(form2026.tax)
      expect(store2027.priorYearSafeHarborRate).toBe(1.1)
      expect(appStore.priorYearSummary?.year).toBe('2026')
      expect(appStore.priorYearSummary?.tax).toBe(form2026.tax)
    })

    it('should calculate Form 8863 Lifetime Learning Credit correctly in 2027', () => {
      const appStore = new AppStore(undefined, '2027')
      const store2027 = appStore.currentUserInputStore
      store2027.w2Income = []
      store2027.addW2Income('Grad Student Tech', 120000)
      store2027.qualifiedEducationExpenses = 12000 // capped at $10k -> $2,000 credit

      expect(appStore.tentativeLifetimeLearningCredit).toBe(2000)
      expect(appStore.educationCreditPhaseoutRatio).toBe(1.0)
      expect(appStore.lifetimeLearningCredit).toBe(2000)
      expect(appStore.nonRefundableCredits).toBe(2000)
    })
  })
})
