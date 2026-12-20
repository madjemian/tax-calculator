import { Card, H3, HTMLTable, FormGroup, Checkbox, Button, Collapse, Callout, Tag } from '@blueprintjs/core'
import { observer } from 'mobx-react-lite'
import { NumericFormat } from 'react-number-format'
import { UserInputStore } from '../../stores/UserInputStore'
import {
  calculateScheduleAI,
  calculateSafeHarborSummary,
} from '../../taxforms/ScheduleAI'
import { DetailedBreakdownTable } from '../estimated-payments/DetailedBreakdownTable'
import NumberInput from '../NumberInput'
import { useContext, useState } from 'react'
import { appStoreContext } from '../../stores/stores'

const EstimatedPaymentsTab = observer((props: { store: UserInputStore }) => {
  const { store } = props
  const appStore = useContext(appStoreContext)
  const [showDetails, setShowDetails] = useState(false)

  const currentYear = store.taxYear || '2026'
  const priorYear = String(parseInt(currentYear, 10) - 1)
  const priorYearSummary = appStore.priorYearSummary

  // Perform Schedule AI Calculations (already incorporates 90% current-year rule,
  // capped by 100%/110% of prior-year total tax when priorYearTax > 0)
  const calculations = calculateScheduleAI(store)
  const safeHarbor = calculateSafeHarborSummary(
    appStore.tax,
    store.priorYearTax,
    store.priorYearSafeHarborRate
  )

  const totalRequired = calculations.reduce((sum, c) => sum + c.requiredPayment, 0)

  const w2Q = store.w2IncomeQuarterly
  const bizQ = store.businessProfitQuarterly
  const whQ = store.withholdingQuarterly

  const hasPriorYearTax = store.priorYearTax > 0

  // Gross safe harbor totals & equal quarterly installments (before withholding/payments)
  const annual90 = Math.max(0, appStore.tax) * 0.90
  const quarterly90 = annual90 / 4

  const annual100 = hasPriorYearTax ? store.priorYearTax * 1.0 : 0
  const quarterly100 = annual100 / 4

  const annual110 = hasPriorYearTax ? store.priorYearTax * 1.1 : 0
  const quarterly110 = annual110 / 4

  // Highlight a safe harbor column ONLY if Schedule AI was actually capped by it
  const anyQuarterCapped = calculations.some((c) => c.isCappedBySafeHarbor)
  let cappedByColumn: '90' | '100' | '110' | null = null
  if (anyQuarterCapped) {
    if (safeHarbor.isPriorYearCapBinding) {
      cappedByColumn = store.priorYearSafeHarborRate === 1.0 ? '100' : '110'
    } else {
      cappedByColumn = '90'
    }
  }

  const getHeaderStyle = (col: '90' | '100' | '110', isFirstSafeHarbor: boolean = false) => {
    const isCapping = cappedByColumn === col
    return {
      borderLeft: isFirstSafeHarbor ? '2px solid #d8e1e8' : undefined,
      backgroundColor: isCapping ? '#e6f7ee' : undefined,
      borderBottom: isCapping ? '3px solid #0f9960' : undefined,
      color: isCapping ? '#0a6640' : undefined,
      textDecoration: isCapping ? 'underline' : undefined,
      whiteSpace: 'nowrap' as const,
    }
  }

  const getCellStyle = (
    col: '90' | '100' | '110',
    rowCapped: boolean,
    isFirstSafeHarbor: boolean = false
  ) => {
    const isCappingCol = cappedByColumn === col
    const isCappedCell = isCappingCol && rowCapped
    return {
      borderLeft: isFirstSafeHarbor ? '2px solid #d8e1e8' : undefined,
      backgroundColor: isCappedCell ? '#e6f7ee' : isCappingCol ? '#f4fbf7' : undefined,
      fontWeight: isCappedCell ? ('bold' as const) : ('normal' as const),
      color: isCappedCell ? '#0a6640' : undefined,
    }
  }

  const getFooterCellStyle = (col: '90' | '100' | '110', isFirstSafeHarbor: boolean = false) => {
    const isCapping = cappedByColumn === col
    return {
      borderLeft: isFirstSafeHarbor ? '2px solid #d8e1e8' : undefined,
      backgroundColor: isCapping ? '#e6f7ee' : undefined,
      fontWeight: 'bold' as const,
      color: isCapping ? '#0a6640' : undefined,
      textDecoration: isCapping ? 'underline' : undefined,
    }
  }

  const sumQ = (q: { q1: number; q2: number; q3: number; q4: number }) =>
    q.q1 + q.q2 + q.q3 + q.q4

  const summaryRows = [
    { label: 'W2 Income', data: w2Q, total: sumQ(w2Q) },
    { label: 'Business Net Profit', data: bizQ, total: sumQ(bizQ) },
    { label: 'Total Withholding', data: whQ, total: sumQ(whQ) },
  ]

  return (
    <>
      <H3>Quarterly Income & Withholding Summary</H3>
      <Card style={{ marginBottom: '24px' }}>
        <p style={{ color: '#5c7080', fontSize: '0.9em', marginTop: 0, marginBottom: '12px' }}>
          Values below flow automatically from the <strong>Work Income</strong> tab (entries in <em>Quarterly</em> mode use their exact Q1–Q4 amounts; entries in <em>Annual</em> mode are distributed evenly across Q1–Q4; Option Exercise and Roth Conversion withholding is placed by transaction date).
        </p>
        <HTMLTable striped style={{ width: '100%' }}>
          <thead>
            <tr>
              <th style={{ width: '28%' }}>Category</th>
              <th style={{ width: '14%' }}>Q1</th>
              <th style={{ width: '14%' }}>Q2</th>
              <th style={{ width: '14%' }}>Q3</th>
              <th style={{ width: '14%' }}>Q4</th>
              <th style={{ width: '16%' }}>Annual Total</th>
            </tr>
          </thead>
          <tbody>
            {summaryRows.map((row) => (
              <tr key={row.label}>
                <td><strong>{row.label}</strong></td>
                <td>
                  <NumericFormat value={Math.round(row.data.q1)} displayType="text" thousandSeparator={true} prefix="$" />
                </td>
                <td>
                  <NumericFormat value={Math.round(row.data.q2)} displayType="text" thousandSeparator={true} prefix="$" />
                </td>
                <td>
                  <NumericFormat value={Math.round(row.data.q3)} displayType="text" thousandSeparator={true} prefix="$" />
                </td>
                <td>
                  <NumericFormat value={Math.round(row.data.q4)} displayType="text" thousandSeparator={true} prefix="$" />
                </td>
                <td style={{ fontWeight: 'bold' }}>
                  <NumericFormat value={Math.round(row.total)} displayType="text" thousandSeparator={true} prefix="$" />
                </td>
              </tr>
            ))}
          </tbody>
        </HTMLTable>
      </Card>

      <H3>Schedule AI (Annualized Income Installment)</H3>
      <Card style={{ marginBottom: '16px' }}>
        <div style={{ display: 'flex', gap: '24px', flexWrap: 'wrap', alignItems: 'center', marginBottom: '16px' }}>
          <FormGroup
            label={<strong>Prior Year Total Tax ({priorYear} Form 1040, Line 24)</strong>}
            helperText="Enter prior-year total federal tax to display 100%/110% safe harbor values and cap Schedule AI (leave $0 for no prior-year cap)."
            style={{ minWidth: '240px', maxWidth: '400px', marginBottom: 0 }}
          >
            <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
              <div style={{ flex: 1 }}>
                <NumberInput
                  value={store.priorYearTax}
                  allowNegative={false}
                  changeFunction={(v) => store.setPriorYearTax(v)}
                />
              </div>
              {priorYearSummary && priorYearSummary.tax > 0 && (
                <Button
                  small
                  outlined
                  intent="primary"
                  onClick={() => {
                    store.setPriorYearTax(priorYearSummary.tax)
                    store.setPriorYearSafeHarborRate(priorYearSummary.suggestedRate)
                  }}
                >
                  Use {priorYearSummary.year} Tax (
                  <NumericFormat
                    value={Math.round(priorYearSummary.tax)}
                    displayType="text"
                    thousandSeparator={true}
                    prefix="$"
                  />
                  )
                </Button>
              )}
            </div>
          </FormGroup>

          <Checkbox
            checked={store.priorYearSafeHarborRate === 1.1}
            onChange={(e) => store.setPriorYearSafeHarborRate(e.currentTarget.checked ? 1.1 : 1.0)}
            label={`${priorYear} AGI > $150,000 (prior-year safe harbor requires 110% instead of 100%)`}
            style={{ marginBottom: 0, marginTop: '4px' }}
          />
        </div>

        <Callout
          intent={cappedByColumn ? 'success' : 'primary'}
          style={{ marginBottom: '20px', fontSize: '0.9em' }}
        >
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '16px', alignItems: 'center', justifyContent: 'space-between' }}>
            <div>
              <strong>Required Annual Payment (Form 2210, Line 9):</strong>{' '}
              <NumericFormat value={Math.round(safeHarbor.requiredAnnualPayment)} displayType="text" thousandSeparator={true} prefix="$" />
              {' '}
              (
              <NumericFormat value={Math.round(safeHarbor.regularQuarterlyInstallment)} displayType="text" thousandSeparator={true} prefix="$" />
              /qtr cap — smaller of 90% of {currentYear} tax
              {hasPriorYearTax ? ` or ${Math.round(safeHarbor.priorYearSafeHarborRate * 100)}% of ${priorYear} tax` : ''})
            </div>
            {cappedByColumn ? (
              <Tag intent="success" round>
                Capped by {cappedByColumn === '90' ? `90% (${currentYear})` : `${cappedByColumn}% (${priorYear})`}
              </Tag>
            ) : (
              <Tag intent="none" round>
                Not Capped by Safe Harbor
              </Tag>
            )}
          </div>
        </Callout>

        <div style={{ overflowX: 'auto' }}>
          <HTMLTable striped style={{ width: '100%' }}>
            <thead>
              <tr>
                <th>Period</th>
                <th>Annualized Tax</th>
                <th>Cumulative Target</th>
                <th>Withholding Applied</th>
                <th>Required Payment</th>
                <th style={getHeaderStyle('90', true)}>
                  90% ({currentYear})
                </th>
                <th style={getHeaderStyle('100')}>
                  100% ({priorYear})
                </th>
                <th style={getHeaderStyle('110')}>
                  110% ({priorYear})
                </th>
              </tr>
            </thead>
            <tbody>
              {calculations.map((row, i) => (
                <tr key={i}>
                  <td style={{ whiteSpace: 'nowrap' }}>{row.periodName}</td>
                  <td><NumericFormat value={Math.round(row.annualizedTax)} displayType="text" thousandSeparator={true} prefix="$" /></td>
                  <td>
                    <NumericFormat value={Math.round(row.cumulativeTarget)} displayType="text" thousandSeparator={true} prefix="$" />
                    {row.isCappedBySafeHarbor && (
                      <Tag minimal intent="success" style={{ marginLeft: '6px' }}>Capped</Tag>
                    )}
                  </td>
                  <td>
                    <NumericFormat value={Math.round(row.withholdingDeemedPaid)} displayType="text" thousandSeparator={true} prefix="$" />
                  </td>
                  <td style={{ fontWeight: 'bold', color: '#106ba3' }}>
                    <NumericFormat value={Math.round(row.requiredPayment)} displayType="text" thousandSeparator={true} prefix="$" />
                  </td>
                  <td style={getCellStyle('90', row.isCappedBySafeHarbor, true)}>
                    <NumericFormat value={Math.round(quarterly90)} displayType="text" thousandSeparator={true} prefix="$" />
                  </td>
                  <td style={getCellStyle('100', row.isCappedBySafeHarbor)}>
                    {hasPriorYearTax ? (
                      <NumericFormat value={Math.round(quarterly100)} displayType="text" thousandSeparator={true} prefix="$" />
                    ) : (
                      <span style={{ color: '#8a9ba8' }}>—</span>
                    )}
                  </td>
                  <td style={getCellStyle('110', row.isCappedBySafeHarbor)}>
                    {hasPriorYearTax ? (
                      <NumericFormat value={Math.round(quarterly110)} displayType="text" thousandSeparator={true} prefix="$" />
                    ) : (
                      <span style={{ color: '#8a9ba8' }}>—</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr style={{ borderTop: '2px solid #ccc' }}>
                <td colSpan={4} style={{ textAlign: 'right', fontWeight: 'bold' }}>Total Estimated Payments Required:</td>
                <td style={{ fontWeight: 'bold' }}>
                  <NumericFormat value={Math.round(totalRequired)} displayType="text" thousandSeparator={true} prefix="$" />
                </td>
                <td style={getFooterCellStyle('90', true)}>
                  <NumericFormat value={Math.round(annual90)} displayType="text" thousandSeparator={true} prefix="$" />
                </td>
                <td style={getFooterCellStyle('100')}>
                  {hasPriorYearTax ? (
                    <NumericFormat value={Math.round(annual100)} displayType="text" thousandSeparator={true} prefix="$" />
                  ) : (
                    <span style={{ color: '#8a9ba8' }}>—</span>
                  )}
                </td>
                <td style={getFooterCellStyle('110')}>
                  {hasPriorYearTax ? (
                    <NumericFormat value={Math.round(annual110)} displayType="text" thousandSeparator={true} prefix="$" />
                  ) : (
                    <span style={{ color: '#8a9ba8' }}>—</span>
                  )}
                </td>
              </tr>
            </tfoot>
          </HTMLTable>
        </div>

        <div style={{ marginTop: '20px' }}>
          <Button
            minimal
            small
            rightIcon={showDetails ? 'chevron-up' : 'chevron-down'}
            onClick={() => setShowDetails(!showDetails)}
          >
            {showDetails ? 'Hide Detailed Calculation Breakdown' : 'Show Detailed Calculation Breakdown'}
          </Button>

          <Collapse isOpen={showDetails}>
            <DetailedBreakdownTable calculations={calculations} />
          </Collapse>
        </div>

        <div style={{ marginTop: '16px', fontSize: '0.9em', color: '#666' }}>
          * <strong>Required Payment</strong> is the net check/Direct Pay amount needed each quarter under Schedule AI after subtracting your cumulative withholding. The <strong>90% ({currentYear})</strong>, <strong>100% ({priorYear})</strong>, and <strong>110% ({priorYear})</strong> columns show the gross quarterly safe harbor amounts (25% of annual safe harbor each quarter, before withholding) and annual totals; a column is highlighted only when Schedule AI is capped by that safe harbor.
        </div>
      </Card>
    </>
  )
})

export default EstimatedPaymentsTab
