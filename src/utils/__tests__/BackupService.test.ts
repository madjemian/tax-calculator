import { BackupService } from '../BackupService'
import type { UserInputData } from '../../stores/UserInputStore'

describe('BackupService', () => {
  const sampleData: UserInputData = {
    taxYear: '2027',
    w2Income: [{ id: '1', name: 'Grad Assistant', income: 30000, withholding: 2000 }],
    businessIncome: [],
    optionExercises: [],
    rothConversions: [],
    investmentIncome: {
      taxFreeInterest: { q1: 0, q2: 0, q3: 0, q4: 0 },
      taxableInterest: { q1: 0, q2: 0, q3: 0, q4: 0 },
      qualifiedDividends: { q1: 0, q2: 0, q3: 0, q4: 0 },
      nonQualifiedDividends: { q1: 0, q2: 0, q3: 0, q4: 0 },
      longTermCapitalGains: { q1: 0, q2: 0, q3: 0, q4: 0 },
      shortTermCapitalGains: { q1: 0, q2: 0, q3: 0, q4: 0 },
    },
    hsaContribution: 0,
    _401kContribution: 0,
    _403bContribution: 0,
    propertyTaxes: 0,
    withholding1: 0,
    withholding2: 0,
    taxPaidQ1: 0,
    taxPaidQ2: 0,
    taxPaidQ3: 0,
    taxPaidQ4: 0,
    optionExerciseWithholding: 0,
    foreignTaxCredit: 0,
    qualifiedEducationExpenses: 9500,
  }

  it('creates a backup with metadata and preserves qualifiedEducationExpenses', () => {
    const backup = BackupService.createBackup(sampleData, '2027')
    expect(backup.metadata.taxYear).toBe('2027')
    expect(backup.data.qualifiedEducationExpenses).toBe(9500)
    expect(backup.data.w2Income.length).toBe(1)
  })

  it('validates and normalizes backup files with education expenses', () => {
    const backup = BackupService.createBackup(sampleData, '2027')
    const result = BackupService.validateAndNormalizeBackupFile(backup, '2027')

    expect(result.isValid).toBe(true)
    expect(result.normalizedData?.qualifiedEducationExpenses).toBe(9500)
  })

  it('defaults qualifiedEducationExpenses to 0 when missing from legacy backups', () => {
    const legacyBackup = {
      metadata: { version: '1.0', taxYear: '2026', timestamp: '2026-01-01', appVersion: '1.0.0' },
      data: {
        w2Income: [],
        businessIncome: [],
        optionExercises: [],
        rothConversions: [],
        hsaContribution: 0,
        _401kContribution: 0,
        _403bContribution: 0,
        propertyTaxes: 0,
        withholding1: 0,
        withholding2: 0,
        taxPaidQ1: 0,
        taxPaidQ2: 0,
        taxPaidQ3: 0,
        taxPaidQ4: 0,
        optionExerciseWithholding: 0,
        foreignTaxCredit: 0,
        // qualifiedEducationExpenses omitted
      },
    }

    const result = BackupService.validateAndNormalizeBackupFile(legacyBackup, '2026')
    expect(result.isValid).toBe(true)
    expect(result.normalizedData?.qualifiedEducationExpenses).toBe(0)
    expect(result.normalizedData?.priorYearTax).toBe(0)
    expect(result.normalizedData?.priorYearSafeHarborRate).toBe(1.1)
  })
})
