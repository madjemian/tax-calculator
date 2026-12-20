import { makeAutoObservable } from 'mobx'
import { v4 as uuidv4 } from 'uuid'
import type { W2Income, OptionExercise, InvestmentIncome, QuarterlyData, BusinessIncome, RothConversion } from '../types'
import { BackupService } from '../utils/BackupService'
import { getTaxYearConfig } from '../config/taxYears'

export type UserInputData = {
  w2Income: W2Income[]
  businessIncome: BusinessIncome[]
  optionExercises: OptionExercise[]
  rothConversions: RothConversion[]
  w2IncomeQuarterly?: QuarterlyData
  businessProfitQuarterly?: QuarterlyData
  withholdingQuarterly?: QuarterlyData
  investmentIncome: InvestmentIncome
  hsaContribution: number
  _401kContribution: number
  _403bContribution: number
  propertyTaxes: number
  withholding1: number
  withholding2: number
  taxPaidQ1: number
  taxPaidQ2: number
  taxPaidQ3: number
  taxPaidQ4: number
  optionExerciseWithholding: number
  foreignTaxCredit: number
  qualifiedEducationExpenses?: number
  priorYearTax?: number
  priorYearSafeHarborRate?: number
  taxYear?: string
}

export class UserInputStore implements UserInputData {
  // This class will handle user inputs for the tax calculator
  // It will manage the state of user inputs and provide methods to update them

  taxYear: string = '2026'

  // Work income fields
  w2Income: W2Income[] = []
  businessIncome: BusinessIncome[] = []
  optionExercises: OptionExercise[] = []
  rothConversions: RothConversion[] = []

  // Investment income fields (quarterly)
  investmentIncome: InvestmentIncome = {
    taxFreeInterest: { q1: 0, q2: 0, q3: 0, q4: 0 },
    taxableInterest: { q1: 0, q2: 0, q3: 0, q4: 0 },
    qualifiedDividends: { q1: 0, q2: 0, q3: 0, q4: 0 },
    nonQualifiedDividends: { q1: 0, q2: 0, q3: 0, q4: 0 },
    longTermCapitalGains: { q1: 0, q2: 0, q3: 0, q4: 0 },
    shortTermCapitalGains: { q1: 0, q2: 0, q3: 0, q4: 0 },
  }

  // income deduction fields
  hsaContribution: number = 0
  _401kContribution: number = 0
  _403bContribution: number = 0
  propertyTaxes: number = 0

  // taxes paid
  withholding1: number = 0
  withholding2: number = 0
  taxPaidQ1: number = 0
  taxPaidQ2: number = 0
  taxPaidQ3: number = 0
  taxPaidQ4: number = 0
  optionExerciseWithholding: number = 0
  foreignTaxCredit: number = 0
  qualifiedEducationExpenses: number = 0
  priorYearTax: number = 0
  priorYearSafeHarborRate: number = 1.1

  constructor(initialData?: UserInputData, taxYear: string = '2026') {
    // Initialize any necessary state or properties here
    makeAutoObservable(this)
    this.taxYear = taxYear
    if (initialData) {
      this.deserialize(initialData)
    } else {
      // Initialize with default W2 entries if no data
      this.addW2Income('Matt', 0)
      this.addW2Income('Megan', 0)
    }
  }

  setTaxYear(year: string) {
    this.taxYear = year
  }

  serialize(): UserInputData {
    return {
      taxYear: this.taxYear,
      w2Income: this.w2Income,
      businessIncome: this.businessIncome,
      optionExercises: this.optionExercises,
      rothConversions: this.rothConversions,
      w2IncomeQuarterly: this.w2IncomeQuarterly,
      businessProfitQuarterly: this.businessProfitQuarterly,
      withholdingQuarterly: this.withholdingQuarterly,
      investmentIncome: this.investmentIncome,
      hsaContribution: this.hsaContribution,
      _401kContribution: this._401kContribution,
      _403bContribution: this._403bContribution,
      propertyTaxes: this.propertyTaxes,
      withholding1: this.withholding1,
      withholding2: this.withholding2,
      taxPaidQ1: this.taxPaidQ1,
      taxPaidQ2: this.taxPaidQ2,
      taxPaidQ3: this.taxPaidQ3,
      taxPaidQ4: this.taxPaidQ4,
      optionExerciseWithholding: this.optionExerciseWithholding,
      foreignTaxCredit: this.foreignTaxCredit,
      qualifiedEducationExpenses: this.qualifiedEducationExpenses,
      priorYearTax: this.priorYearTax,
      priorYearSafeHarborRate: this.priorYearSafeHarborRate,
    }
  }

  deserialize(data: UserInputData) {
    if (data) {
      if (data.taxYear) {
        this.taxYear = data.taxYear
      }
      this.w2Income = (data.w2Income || []).map(w2 => {
        const item: W2Income = {
          ...w2,
          income: w2.income ?? 0,
          withholding: w2.withholding ?? 0,
        }
        if (item.incomeQuarterly) {
          item.incomeQuarterly = {
            q1: item.incomeQuarterly.q1 || 0,
            q2: item.incomeQuarterly.q2 || 0,
            q3: item.incomeQuarterly.q3 || 0,
            q4: item.incomeQuarterly.q4 || 0,
          }
        }
        if (item.withholdingQuarterly) {
          item.withholdingQuarterly = {
            q1: item.withholdingQuarterly.q1 || 0,
            q2: item.withholdingQuarterly.q2 || 0,
            q3: item.withholdingQuarterly.q3 || 0,
            q4: item.withholdingQuarterly.q4 || 0,
          }
        }
        if (item.isQuarterly) {
          if (item.incomeQuarterly) {
            item.income = this.sumQuarterly(item.incomeQuarterly)
          }
          if (item.withholdingQuarterly) {
            item.withholding = this.sumQuarterly(item.withholdingQuarterly)
          }
        }
        return item
      })
      this.businessIncome = (data.businessIncome || []).map(b => {
        const item: BusinessIncome = {
          ...b,
          income: b.income ?? 0,
          expenses: b.expenses ?? 0,
        }
        if (item.incomeQuarterly) {
          item.incomeQuarterly = {
            q1: item.incomeQuarterly.q1 || 0,
            q2: item.incomeQuarterly.q2 || 0,
            q3: item.incomeQuarterly.q3 || 0,
            q4: item.incomeQuarterly.q4 || 0,
          }
        }
        if (item.expensesQuarterly) {
          item.expensesQuarterly = {
            q1: item.expensesQuarterly.q1 || 0,
            q2: item.expensesQuarterly.q2 || 0,
            q3: item.expensesQuarterly.q3 || 0,
            q4: item.expensesQuarterly.q4 || 0,
          }
        }
        if (item.isQuarterly) {
          if (item.incomeQuarterly) {
            item.income = this.sumQuarterly(item.incomeQuarterly)
          }
          if (item.expensesQuarterly) {
            item.expenses = this.sumQuarterly(item.expensesQuarterly)
          }
        }
        return item
      })
      this.optionExercises = data.optionExercises || []
      this.rothConversions = data.rothConversions || []
      this.investmentIncome = {
        taxFreeInterest: data.investmentIncome?.taxFreeInterest || { q1: 0, q2: 0, q3: 0, q4: 0 },
        taxableInterest: data.investmentIncome?.taxableInterest || { q1: 0, q2: 0, q3: 0, q4: 0 },
        qualifiedDividends: data.investmentIncome?.qualifiedDividends || { q1: 0, q2: 0, q3: 0, q4: 0 },
        nonQualifiedDividends: data.investmentIncome?.nonQualifiedDividends || { q1: 0, q2: 0, q3: 0, q4: 0 },
        longTermCapitalGains: data.investmentIncome?.longTermCapitalGains || { q1: 0, q2: 0, q3: 0, q4: 0 },
        shortTermCapitalGains: data.investmentIncome?.shortTermCapitalGains || { q1: 0, q2: 0, q3: 0, q4: 0 },
      }
      this.hsaContribution = data.hsaContribution
      this._401kContribution = data._401kContribution
      this._403bContribution = data._403bContribution
      this.propertyTaxes = data.propertyTaxes
      this.withholding1 = data.withholding1
      this.withholding2 = data.withholding2
      this.taxPaidQ1 = data.taxPaidQ1
      this.taxPaidQ2 = data.taxPaidQ2
      this.taxPaidQ3 = data.taxPaidQ3
      this.taxPaidQ4 = data.taxPaidQ4
      this.optionExerciseWithholding = data.optionExerciseWithholding
      this.foreignTaxCredit = data.foreignTaxCredit
      this.qualifiedEducationExpenses = data.qualifiedEducationExpenses ?? 0
      this.priorYearTax = data.priorYearTax ?? 0
      this.priorYearSafeHarborRate = data.priorYearSafeHarborRate === 1.0 ? 1.0 : 1.1
    }
  }

  // Methods to update the state
  addW2Income(name: string = 'New W2', income: number = 0, withholding: number = 0, daysInCA?: number) {
    const id = uuidv4()
    this.w2Income.push({ id, name, income, withholding, daysInCA })
  }

  updateW2Income(id: string, updates: Partial<Omit<W2Income, 'id'>>) {
    const w2 = this.w2Income.find(w => w.id === id)
    if (w2) {
      Object.assign(w2, updates)
      if (!w2.isQuarterly) {
        if (updates.income !== undefined && updates.incomeQuarterly === undefined) {
          w2.incomeQuarterly = undefined
        }
        if (updates.withholding !== undefined && updates.withholdingQuarterly === undefined) {
          w2.withholdingQuarterly = undefined
        }
      }
    }
  }

  toggleW2Quarterly(id: string, isQuarterly?: boolean) {
    const w2 = this.w2Income.find(w => w.id === id)
    if (!w2) return
    const nextMode = isQuarterly !== undefined ? isQuarterly : !w2.isQuarterly
    if (nextMode) {
      if (!w2.incomeQuarterly || Math.abs(this.sumQuarterly(w2.incomeQuarterly) - w2.income) > 0.01) {
        const q = (w2.income || 0) / 4
        w2.incomeQuarterly = { q1: q, q2: q, q3: q, q4: q }
      }
      if (!w2.withholdingQuarterly || Math.abs(this.sumQuarterly(w2.withholdingQuarterly) - w2.withholding) > 0.01) {
        const q = (w2.withholding || 0) / 4
        w2.withholdingQuarterly = { q1: q, q2: q, q3: q, q4: q }
      }
      w2.income = this.sumQuarterly(w2.incomeQuarterly)
      w2.withholding = this.sumQuarterly(w2.withholdingQuarterly)
    } else {
      if (w2.incomeQuarterly) {
        w2.income = this.sumQuarterly(w2.incomeQuarterly)
      }
      if (w2.withholdingQuarterly) {
        w2.withholding = this.sumQuarterly(w2.withholdingQuarterly)
      }
    }
    w2.isQuarterly = nextMode
  }

  updateW2Quarterly(id: string, field: 'incomeQuarterly' | 'withholdingQuarterly', quarter: keyof QuarterlyData, value: number) {
    const w2 = this.w2Income.find(w => w.id === id)
    if (!w2) return
    if (!w2[field]) {
      const base = field === 'incomeQuarterly' ? (w2.income || 0) / 4 : (w2.withholding || 0) / 4
      w2[field] = { q1: base, q2: base, q3: base, q4: base }
    }
    w2[field]![quarter] = value
    if (field === 'incomeQuarterly') {
      w2.income = this.sumQuarterly(w2.incomeQuarterly!)
    } else {
      w2.withholding = this.sumQuarterly(w2.withholdingQuarterly!)
    }
  }

  removeW2Income(id: string) {
    this.w2Income = this.w2Income.filter(w => w.id !== id)
  }

  addBusinessIncome(name: string = 'New 1099', income: number = 0, expenses: number = 0) {
    const id = uuidv4()
    this.businessIncome.push({ id, name, income, expenses })
  }

  updateBusinessIncome(id: string, updates: Partial<Omit<BusinessIncome, 'id'>>) {
    const business = this.businessIncome.find(b => b.id === id)
    if (business) {
      Object.assign(business, updates)
      if (!business.isQuarterly) {
        if (updates.income !== undefined && updates.incomeQuarterly === undefined) {
          business.incomeQuarterly = undefined
        }
        if (updates.expenses !== undefined && updates.expensesQuarterly === undefined) {
          business.expensesQuarterly = undefined
        }
      }
    }
  }

  toggleBusinessQuarterly(id: string, isQuarterly?: boolean) {
    const business = this.businessIncome.find(b => b.id === id)
    if (!business) return
    const nextMode = isQuarterly !== undefined ? isQuarterly : !business.isQuarterly
    if (nextMode) {
      if (!business.incomeQuarterly || Math.abs(this.sumQuarterly(business.incomeQuarterly) - business.income) > 0.01) {
        const q = (business.income || 0) / 4
        business.incomeQuarterly = { q1: q, q2: q, q3: q, q4: q }
      }
      if (!business.expensesQuarterly || Math.abs(this.sumQuarterly(business.expensesQuarterly) - business.expenses) > 0.01) {
        const q = (business.expenses || 0) / 4
        business.expensesQuarterly = { q1: q, q2: q, q3: q, q4: q }
      }
      business.income = this.sumQuarterly(business.incomeQuarterly)
      business.expenses = this.sumQuarterly(business.expensesQuarterly)
    } else {
      if (business.incomeQuarterly) {
        business.income = this.sumQuarterly(business.incomeQuarterly)
      }
      if (business.expensesQuarterly) {
        business.expenses = this.sumQuarterly(business.expensesQuarterly)
      }
    }
    business.isQuarterly = nextMode
  }

  updateBusinessQuarterly(id: string, field: 'incomeQuarterly' | 'expensesQuarterly', quarter: keyof QuarterlyData, value: number) {
    const business = this.businessIncome.find(b => b.id === id)
    if (!business) return
    if (!business[field]) {
      const base = field === 'incomeQuarterly' ? (business.income || 0) / 4 : (business.expenses || 0) / 4
      business[field] = { q1: base, q2: base, q3: base, q4: base }
    }
    business[field]![quarter] = value
    if (field === 'incomeQuarterly') {
      business.income = this.sumQuarterly(business.incomeQuarterly!)
    } else {
      business.expenses = this.sumQuarterly(business.expensesQuarterly!)
    }
  }

  removeBusinessIncome(id: string) {
    this.businessIncome = this.businessIncome.filter(b => b.id !== id)
  }

  addOptionExercise(date: string = new Date().toISOString().split('T')[0], amount: number = 0, withholding: number = 0, caTaxablePercent?: number) {
    const id = uuidv4()
    this.optionExercises.push({ id, date, amount, withholding, caTaxablePercent })
  }

  updateOptionExercise(id: string, updates: Partial<Omit<OptionExercise, 'id'>>) {
    const option = this.optionExercises.find(o => o.id === id)
    if (option) {
      Object.assign(option, updates)
    }
  }

  removeOptionExercise(id: string) {
    this.optionExercises = this.optionExercises.filter(o => o.id !== id)
  }

  addRothConversion(name: string = 'Roth Conversion', amount: number = 0, date: string = new Date().toISOString().split('T')[0], withholding: number = 0, caTaxablePercent: number = 0) {
    const id = uuidv4()
    this.rothConversions.push({ id, name, date, amount, withholding, caTaxablePercent })
  }

  updateRothConversion(id: string, updates: Partial<Omit<RothConversion, 'id'>>) {
    const conversion = this.rothConversions.find(r => r.id === id)
    if (conversion) {
      Object.assign(conversion, updates)
    }
  }

  removeRothConversion(id: string) {
    this.rothConversions = this.rothConversions.filter(r => r.id !== id)
  }

  updateW2IncomeQuarterly(quarter: keyof QuarterlyData, value: number) {
    if (this.w2Income.length === 0) {
      this.addW2Income('New W2', 0)
    }
    const w2 = this.w2Income[0]
    if (!w2.isQuarterly) {
      this.toggleW2Quarterly(w2.id, true)
    }
    this.updateW2Quarterly(w2.id, 'incomeQuarterly', quarter, value)
  }

  updateBusinessProfitQuarterly(quarter: keyof QuarterlyData, value: number) {
    if (this.businessIncome.length === 0) {
      this.addBusinessIncome('New 1099', 0, 0)
    }
    const b = this.businessIncome[0]
    if (!b.isQuarterly) {
      this.toggleBusinessQuarterly(b.id, true)
    }
    this.updateBusinessQuarterly(b.id, 'incomeQuarterly', quarter, value)
  }

  updateWithholdingQuarterly(quarter: keyof QuarterlyData, value: number) {
    if (this.w2Income.length === 0) {
      this.addW2Income('New W2', 0)
    }
    const w2 = this.w2Income[0]
    if (!w2.isQuarterly) {
      this.toggleW2Quarterly(w2.id, true)
    }
    this.updateW2Quarterly(w2.id, 'withholdingQuarterly', quarter, value)
  }

  updateInvestmentIncome(category: keyof InvestmentIncome, quarter: keyof QuarterlyData, value: number) {
    this.investmentIncome[category][quarter] = value
  }
  setHsaContribution(value: number) {
    this.hsaContribution = value
  }
  set401kContribution(value: number) {
    this._401kContribution = value
  }
  set403bContribution(value: number) {
    this._403bContribution = value
  }


  setWithholding1(value: number) {
    this.withholding1 = value
  }
  setWithholding2(value: number) {
    this.withholding2 = value
  }
  setTaxPaidQ1(value: number) {
    this.taxPaidQ1 = value
  }
  setTaxPaidQ2(value: number) {
    this.taxPaidQ2 = value
  }
  setTaxPaidQ3(value: number) {
    this.taxPaidQ3 = value
  }
  setTaxPaidQ4(value: number) {
    this.taxPaidQ4 = value
  }
  setOptionExerciseWithholding(value: number) {
    this.optionExerciseWithholding = value
  }
  setForeignTaxCredit(value: number) {
    this.foreignTaxCredit = value
  }
  setQualifiedEducationExpenses(value: number) {
    this.qualifiedEducationExpenses = value
  }
  setPriorYearTax(value: number) {
    this.priorYearTax = Math.max(0, value)
  }
  setPriorYearSafeHarborRate(rate: number) {
    this.priorYearSafeHarborRate = rate === 1.0 ? 1.0 : 1.1
  }

  // Helper method to sum quarterly data
  private sumQuarterly(data: QuarterlyData): number {
    return (data?.q1 ?? 0) + (data?.q2 ?? 0) + (data?.q3 ?? 0) + (data?.q4 ?? 0)
  }

  private getQuarterFromDate(dateStr: string): keyof QuarterlyData | null {
    if (!dateStr) return null
    const parts = dateStr.split('-')
    if (parts.length < 2) return null
    const month = parseInt(parts[1], 10)
    if (isNaN(month) || month < 1 || month > 12) return null
    if (month <= 3) return 'q1'
    if (month <= 6) return 'q2'
    if (month <= 9) return 'q3'
    return 'q4'
  }

  // Computed quarterly distributions for Schedule AI / Estimated Payments
  get w2IncomeQuarterly(): QuarterlyData {
    return this.w2Income.reduce(
      (acc, w2) => {
        if (w2.isQuarterly && w2.incomeQuarterly) {
          acc.q1 += w2.incomeQuarterly.q1 || 0
          acc.q2 += w2.incomeQuarterly.q2 || 0
          acc.q3 += w2.incomeQuarterly.q3 || 0
          acc.q4 += w2.incomeQuarterly.q4 || 0
        } else {
          const perQuarter = (w2.income || 0) / 4
          acc.q1 += perQuarter
          acc.q2 += perQuarter
          acc.q3 += perQuarter
          acc.q4 += perQuarter
        }
        return acc
      },
      { q1: 0, q2: 0, q3: 0, q4: 0 }
    )
  }

  get businessIncomeQuarterly(): QuarterlyData {
    return this.businessIncome.reduce(
      (acc, b) => {
        if (b.isQuarterly && b.incomeQuarterly) {
          acc.q1 += b.incomeQuarterly.q1 || 0
          acc.q2 += b.incomeQuarterly.q2 || 0
          acc.q3 += b.incomeQuarterly.q3 || 0
          acc.q4 += b.incomeQuarterly.q4 || 0
        } else {
          const perQuarter = (b.income || 0) / 4
          acc.q1 += perQuarter
          acc.q2 += perQuarter
          acc.q3 += perQuarter
          acc.q4 += perQuarter
        }
        return acc
      },
      { q1: 0, q2: 0, q3: 0, q4: 0 }
    )
  }

  get businessExpensesQuarterly(): QuarterlyData {
    return this.businessIncome.reduce(
      (acc, b) => {
        if (b.isQuarterly && b.expensesQuarterly) {
          acc.q1 += b.expensesQuarterly.q1 || 0
          acc.q2 += b.expensesQuarterly.q2 || 0
          acc.q3 += b.expensesQuarterly.q3 || 0
          acc.q4 += b.expensesQuarterly.q4 || 0
        } else {
          const perQuarter = (b.expenses || 0) / 4
          acc.q1 += perQuarter
          acc.q2 += perQuarter
          acc.q3 += perQuarter
          acc.q4 += perQuarter
        }
        return acc
      },
      { q1: 0, q2: 0, q3: 0, q4: 0 }
    )
  }

  get businessProfitQuarterly(): QuarterlyData {
    return this.businessIncome.reduce(
      (acc, b) => {
        if (b.isQuarterly && (b.incomeQuarterly || b.expensesQuarterly)) {
          const inc = b.incomeQuarterly || { q1: 0, q2: 0, q3: 0, q4: 0 }
          const exp = b.expensesQuarterly || { q1: 0, q2: 0, q3: 0, q4: 0 }
          acc.q1 += (inc.q1 || 0) - (exp.q1 || 0)
          acc.q2 += (inc.q2 || 0) - (exp.q2 || 0)
          acc.q3 += (inc.q3 || 0) - (exp.q3 || 0)
          acc.q4 += (inc.q4 || 0) - (exp.q4 || 0)
        } else {
          const netProfit = (b.income || 0) - (b.expenses || 0)
          const perQuarter = netProfit / 4
          acc.q1 += perQuarter
          acc.q2 += perQuarter
          acc.q3 += perQuarter
          acc.q4 += perQuarter
        }
        return acc
      },
      { q1: 0, q2: 0, q3: 0, q4: 0 }
    )
  }

  get w2WithholdingQuarterly(): QuarterlyData {
    return this.w2Income.reduce(
      (acc, w2) => {
        if (w2.isQuarterly && w2.withholdingQuarterly) {
          acc.q1 += w2.withholdingQuarterly.q1 || 0
          acc.q2 += w2.withholdingQuarterly.q2 || 0
          acc.q3 += w2.withholdingQuarterly.q3 || 0
          acc.q4 += w2.withholdingQuarterly.q4 || 0
        } else {
          const perQuarter = (w2.withholding || 0) / 4
          acc.q1 += perQuarter
          acc.q2 += perQuarter
          acc.q3 += perQuarter
          acc.q4 += perQuarter
        }
        return acc
      },
      { q1: 0, q2: 0, q3: 0, q4: 0 }
    )
  }

  get withholdingQuarterly(): QuarterlyData {
    const result = { ...this.w2WithholdingQuarterly }

    for (const opt of this.optionExercises) {
      const wh = opt.withholding || 0
      if (wh === 0) continue
      const q = this.getQuarterFromDate(opt.date)
      if (q) {
        result[q] += wh
      } else {
        result.q1 += wh / 4
        result.q2 += wh / 4
        result.q3 += wh / 4
        result.q4 += wh / 4
      }
    }

    for (const conv of this.rothConversions) {
      const wh = conv.withholding || 0
      if (wh === 0) continue
      const q = this.getQuarterFromDate(conv.date)
      if (q) {
        result[q] += wh
      } else {
        result.q1 += wh / 4
        result.q2 += wh / 4
        result.q3 += wh / 4
        result.q4 += wh / 4
      }
    }

    return result
  }

  // Computed properties for derived values
  get totalW2Income(): number {
    const w2Total = this.w2Income.reduce((sum, w2) => sum + w2.income, 0)
    const optionTotal = this.optionExercises.reduce((sum, option) => sum + option.amount, 0)
    return w2Total + optionTotal
  }

  // Individual investment income totals
  get taxFreeInterest(): number {
    return this.sumQuarterly(this.investmentIncome.taxFreeInterest)
  }

  get taxableInterest(): number {
    return this.sumQuarterly(this.investmentIncome.taxableInterest)
  }

  get qualifiedDividends(): number {
    return this.sumQuarterly(this.investmentIncome.qualifiedDividends)
  }

  get nonQualifiedDividends(): number {
    return this.sumQuarterly(this.investmentIncome.nonQualifiedDividends)
  }

  get totalDividends(): number {
    return this.qualifiedDividends + this.nonQualifiedDividends
  }

  get longTermCapitalGains(): number {
    return this.sumQuarterly(this.investmentIncome.longTermCapitalGains)
  }

  get shortTermCapitalGains(): number {
    return this.sumQuarterly(this.investmentIncome.shortTermCapitalGains)
  }

  get totalDeductions(): number {
    return this.hsaContribution + this._401kContribution + this._403bContribution
  }

  get totalW2Withholding(): number {
    return this.w2Income.reduce((sum, w2) => sum + w2.withholding, 0)
  }

  get totalBusinessProfit(): number {
    return this.businessIncome.reduce((sum, b) => sum + (b.income - b.expenses), 0)
  }

  get totalOptionWithholding(): number {
    return this.optionExercises.reduce((sum, option) => sum + option.withholding, 0)
  }

  get totalRothConversions(): number {
    return this.rothConversions.reduce((sum, r) => sum + r.amount, 0)
  }

  get totalRothConversionWithholding(): number {
    return this.rothConversions.reduce((sum, r) => sum + r.withholding, 0)
  }

  get totalWithholding(): number {
    return this.totalW2Withholding + this.totalOptionWithholding + this.totalRothConversionWithholding
  }

  get totalEstimatedTaxPaid(): number {
    return this.taxPaidQ1 + this.taxPaidQ2 + this.taxPaidQ3 + this.taxPaidQ4
  }

  get totalTaxCredit(): number {
    return this.foreignTaxCredit
  }

  get totalRealIncome(): number {
    return (
      this.totalW2Income +
      this.totalBusinessProfit +
      this.totalRothConversions +
      this.taxableInterest +
      this.totalDividends +
      this.longTermCapitalGains +
      this.shortTermCapitalGains +
      this.taxFreeInterest
    )
  }

  // California pre-tax deductions (401k and 403b are allowed; HSA is NOT deductible in CA)
  get totalCAPreTaxDeductions(): number {
    return this._401kContribution + this._403bContribution
  }

  get caStandardDeduction(): number {
    return getTaxYearConfig(this.taxYear).california.standardDeduction
  }

  // California standard deduction or itemized deductions (property taxes without federal SALT cap)
  get totalCADeductions(): number {
    return Math.max(this.propertyTaxes, this.caStandardDeduction)
  }

  // Worldwide AGI for California tax purposes (includes out-of-state tax-free interest as CA taxable)
  get totalCAWorldwideAGI(): number {
    const netW2 = Math.max(this.totalW2Income - this.totalCAPreTaxDeductions, 0)
    return (
      netW2 +
      this.totalBusinessProfit +
      this.totalRothConversions +
      this.taxableInterest +
      this.totalDividends +
      this.longTermCapitalGains +
      this.shortTermCapitalGains +
      this.taxFreeInterest
    )
  }

  // California tax calculations
  get totalCATaxableW2Income(): number {
    const totalW2 = this.w2Income.reduce((sum, w2) => sum + w2.income, 0)
    if (totalW2 === 0) return 0

    // Net W2 after CA pre-tax deductions (401k/403b)
    const netW2Total = Math.max(totalW2 - this.totalCAPreTaxDeductions, 0)

    return this.w2Income.reduce((sum, w2) => {
      const daysInCA = w2.daysInCA ?? 0
      const caPercentage = daysInCA / 365
      const w2Share = w2.income / totalW2
      const netW2Entry = netW2Total * w2Share
      return sum + (netW2Entry * caPercentage)
    }, 0)
  }

  get totalCATaxableOptionIncome(): number {
    return this.optionExercises.reduce((sum, option) => {
      const caPercent = (option.caTaxablePercent ?? 0) / 100
      return sum + (option.amount * caPercent)
    }, 0)
  }

  get totalCATaxableRothConversionIncome(): number {
    return this.rothConversions.reduce((sum, conv) => {
      const caPercent = (conv.caTaxablePercent ?? 0) / 100
      return sum + (conv.amount * caPercent)
    }, 0)
  }

  // CA Source AGI
  get totalCATaxableIncome(): number {
    return (
      this.totalCATaxableW2Income +
      this.totalCATaxableOptionIncome +
      this.totalCATaxableRothConversionIncome
    )
  }

  // Total taxable income base subject to CA tax bracket calculation (Worldwide AGI - CA Deductions)
  get totalCACalculationBase(): number {
    return Math.max(this.totalCAWorldwideAGI - this.totalCADeductions, 0)
  }

  // CA Apportionment Ratio (CA Source AGI / Worldwide AGI)
  get caTaxableRatio(): number {
    const worldwideAGI = this.totalCAWorldwideAGI
    if (worldwideAGI <= 0) return 0
    return Math.min(this.totalCATaxableIncome / worldwideAGI, 1.0)
  }

  rolloverFrom(priorStore: UserInputStore, keepAmounts: boolean = false) {
    if (keepAmounts) {
      const data = priorStore.serialize()
      this.deserialize(data)
      return
    }

    // Copy structure with 0 income amounts
    this.w2Income = priorStore.w2Income.map(w => ({
      id: uuidv4(),
      name: w.name,
      income: 0,
      withholding: 0,
      daysInCA: w.daysInCA,
      isQuarterly: w.isQuarterly,
      incomeQuarterly: w.isQuarterly ? { q1: 0, q2: 0, q3: 0, q4: 0 } : undefined,
      withholdingQuarterly: w.isQuarterly ? { q1: 0, q2: 0, q3: 0, q4: 0 } : undefined,
    }))

    this.businessIncome = priorStore.businessIncome.map(b => ({
      id: uuidv4(),
      name: b.name,
      income: 0,
      expenses: 0,
      isQuarterly: b.isQuarterly,
      incomeQuarterly: b.isQuarterly ? { q1: 0, q2: 0, q3: 0, q4: 0 } : undefined,
      expensesQuarterly: b.isQuarterly ? { q1: 0, q2: 0, q3: 0, q4: 0 } : undefined,
    }))

    this.optionExercises = []
    this.rothConversions = []

    this.investmentIncome = {
      taxFreeInterest: { q1: 0, q2: 0, q3: 0, q4: 0 },
      taxableInterest: { q1: 0, q2: 0, q3: 0, q4: 0 },
      qualifiedDividends: { q1: 0, q2: 0, q3: 0, q4: 0 },
      nonQualifiedDividends: { q1: 0, q2: 0, q3: 0, q4: 0 },
      longTermCapitalGains: { q1: 0, q2: 0, q3: 0, q4: 0 },
      shortTermCapitalGains: { q1: 0, q2: 0, q3: 0, q4: 0 },
    }

    // Deductions carry over as baselines for planning
    this.hsaContribution = priorStore.hsaContribution
    this._401kContribution = priorStore._401kContribution
    this._403bContribution = priorStore._403bContribution
    this.propertyTaxes = priorStore.propertyTaxes
    this.qualifiedEducationExpenses = priorStore.qualifiedEducationExpenses

    // Taxes paid reset to 0 for new year
    this.withholding1 = 0
    this.withholding2 = 0
    this.taxPaidQ1 = 0
    this.taxPaidQ2 = 0
    this.taxPaidQ3 = 0
    this.taxPaidQ4 = 0
    this.optionExerciseWithholding = 0
    this.foreignTaxCredit = 0
    this.priorYearTax = 0
    this.priorYearSafeHarborRate = 1.1
  }

  exportBackup(taxYear?: string) {
    const userData = this.serialize()
    BackupService.exportToFile(userData, taxYear || this.taxYear)
  }

  async importBackup(targetTaxYear?: string): Promise<{ success: boolean; message: string }> {
    try {
      const result = await BackupService.importFromFile(targetTaxYear || this.taxYear)

      if (!result.success) {
        return { success: false, message: result.error || 'Failed to import backup' }
      }

      if (result.data) {
        BackupService.exportToFile(this.serialize(), targetTaxYear || this.taxYear)

        this.deserialize(result.data)

        let message = 'Backup restored successfully!'
        if (result.warnings && result.warnings.length > 0) {
          message += `\n\nWarnings:\n${result.warnings.join('\n')}`
        }

        return { success: true, message }
      }

      return { success: false, message: 'No data found in backup file' }
    } catch (error) {
      return {
        success: false,
        message: `Failed to restore backup: ${error instanceof Error ? error.message : 'Unknown error'}`
      }
    }
  }

}