import { Form8863, type EducationCreditProvider } from '../8863'
import type { EducationCreditConfig } from '../../config/taxYears/types'

describe('Form8863 - Education Credits (Lifetime Learning Credit)', () => {
  const createProvider = (overrides?: {
    expenses?: number
    magi?: number
    taxBeforeCredits?: number
    otherCredits?: number
    config?: EducationCreditConfig
  }): EducationCreditProvider => ({
    getQualifiedEducationExpenses: () => overrides?.expenses ?? 0,
    getModifiedAGI: () => overrides?.magi ?? 100000,
    getTaxBeforeCredits: () => overrides?.taxBeforeCredits ?? 50000,
    getOtherNonRefundableCredits: () => overrides?.otherCredits ?? 0,
    getEducationCreditConfig: overrides?.config ? () => overrides.config! : undefined,
  })

  describe('Part II: Expense Capping and Tentative Credit (Lines 10 & 11)', () => {
    it('calculates 20% on expenses below $10,000', () => {
      const provider = createProvider({ expenses: 5000, magi: 100000 })
      const form = new Form8863(provider)

      expect(form.tentativeCredit()).toBe(1000)
      expect(form.lifetimeLearningCredit()).toBe(1000)
    })

    it('caps expenses at $10,000 for a max credit of $2,000', () => {
      const provider = createProvider({ expenses: 25000, magi: 100000 })
      const form = new Form8863(provider)

      expect(form.tentativeCredit()).toBe(2000)
      expect(form.lifetimeLearningCredit()).toBe(2000)
    })

    it('returns 0 when expenses are 0', () => {
      const provider = createProvider({ expenses: 0, magi: 100000 })
      const form = new Form8863(provider)

      expect(form.tentativeCredit()).toBe(0)
      expect(form.lifetimeLearningCredit()).toBe(0)
    })

    it('handles negative expenses gracefully by clamping to 0', () => {
      const provider = createProvider({ expenses: -500, magi: 100000 })
      const form = new Form8863(provider)

      expect(form.tentativeCredit()).toBe(0)
      expect(form.lifetimeLearningCredit()).toBe(0)
    })
  })

  describe('Part II: MAGI Phase-out (Lines 12–17)', () => {
    it('allows 100% credit when MAGI is at or below phaseout start ($160,000)', () => {
      const provider = createProvider({ expenses: 10000, magi: 160000 })
      const form = new Form8863(provider)

      expect(form.phaseoutRatio()).toBe(1.0)
      expect(form.tentativeCredit()).toBe(2000)
      expect(form.lifetimeLearningCredit()).toBe(2000)
    })

    it('partially phases out linearly between $160,000 and $180,000', () => {
      // At $170,000 MAGI, (180,000 - 170,000) / 20,000 = 0.5 (50% credit)
      const providerMid = createProvider({ expenses: 10000, magi: 170000 })
      const formMid = new Form8863(providerMid)

      expect(formMid.phaseoutRatio()).toBe(0.5)
      expect(formMid.tentativeCredit()).toBe(1000)
      expect(formMid.lifetimeLearningCredit()).toBe(1000)

      // At $175,000 MAGI, (180,000 - 175,000) / 20,000 = 0.25 (25% credit)
      const providerQuarter = createProvider({ expenses: 10000, magi: 175000 })
      const formQuarter = new Form8863(providerQuarter)

      expect(formQuarter.phaseoutRatio()).toBe(0.25)
      expect(formQuarter.tentativeCredit()).toBe(500)
      expect(formQuarter.lifetimeLearningCredit()).toBe(500)
    })

    it('completely phases out (0% credit) when MAGI is at or above $180,000', () => {
      const providerAtCeiling = createProvider({ expenses: 10000, magi: 180000 })
      const formAtCeiling = new Form8863(providerAtCeiling)

      expect(formAtCeiling.phaseoutRatio()).toBe(0)
      expect(formAtCeiling.tentativeCredit()).toBe(0)
      expect(formAtCeiling.lifetimeLearningCredit()).toBe(0)

      const providerAboveCeiling = createProvider({ expenses: 10000, magi: 220000 })
      const formAboveCeiling = new Form8863(providerAboveCeiling)

      expect(formAboveCeiling.phaseoutRatio()).toBe(0)
      expect(formAboveCeiling.tentativeCredit()).toBe(0)
      expect(formAboveCeiling.lifetimeLearningCredit()).toBe(0)
    })
  })

  describe('Part II: Tax Liability Limitation (Lines 18 & 19)', () => {
    it('caps credit at tax before credits if tax liability is lower than credit', () => {
      // $10,000 expenses -> tentative credit $2,000, but tax liability is only $750
      const provider = createProvider({
        expenses: 10000,
        magi: 100000,
        taxBeforeCredits: 750,
        otherCredits: 0,
      })
      const form = new Form8863(provider)

      expect(form.tentativeCredit()).toBe(2000)
      expect(form.lifetimeLearningCredit()).toBe(750)
    })

    it('takes other nonrefundable credits into account against tax liability ceiling', () => {
      // Tax liability is $1,500, foreign tax credit is $1,000 -> remaining ceiling is $500
      const provider = createProvider({
        expenses: 10000,
        magi: 100000,
        taxBeforeCredits: 1500,
        otherCredits: 1000,
      })
      const form = new Form8863(provider)

      expect(form.tentativeCredit()).toBe(2000)
      expect(form.lifetimeLearningCredit()).toBe(500)
    })

    it('returns 0 if other nonrefundable credits exceed tax liability', () => {
      const provider = createProvider({
        expenses: 10000,
        magi: 100000,
        taxBeforeCredits: 500,
        otherCredits: 1000,
      })
      const form = new Form8863(provider)

      expect(form.lifetimeLearningCredit()).toBe(0)
    })
  })

  describe('Custom Tax Year Configuration', () => {
    it('respects custom configuration passed via provider', () => {
      const customConfig: EducationCreditConfig = {
        maxQualifiedExpenses: 5000,
        creditRate: 0.25,
        phaseoutStart: 100000,
        phaseoutEnd: 120000,
      }

      const provider = createProvider({
        expenses: 8000,
        magi: 110000,
        config: customConfig,
      })
      const form = new Form8863(provider)

      // Capped at $5,000 expenses * 25% = $1,250 tentative
      // Phaseout at $110,000: (120,000 - 110,000) / 20,000 = 0.5
      // Tentative credit after phaseout = $1,250 * 0.5 = $625
      expect(form.phaseoutRatio()).toBe(0.5)
      expect(form.tentativeCredit()).toBe(625)
      expect(form.lifetimeLearningCredit()).toBe(625)
    })
  })
})
