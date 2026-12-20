import { Card, H3, HTMLTable, FormGroup, RadioGroup, Radio, Button, Collapse, Callout, Tag } from '@blueprintjs/core'
import { observer } from 'mobx-react-lite'
import { NumericFormat } from 'react-number-format'
import { UserInputStore } from '../../stores/UserInputStore'
import { calculateScheduleAI, calculateSafeHarborSummary } from '../../taxforms/ScheduleAI'
import { DetailedBreakdownTable } from '../estimated-payments/DetailedBreakdownTable'
import NumberInput from '../NumberInput'
import { useContext, useState } from 'react'
import { appStoreContext } from '../../stores/stores'

const EstimatedPaymentsTab = observer((props: { store: UserInputStore }) => {
  const { store } = props
  const appStore = useContext(appStoreContext)
  const [showDetails, setShowDetails] = useState(false)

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
        <div style={{ display: 'flex', gap: '24px', flexWrap: 'wrap', alignItems: 'flex-start', marginBottom: '16px' }}>
          <FormGroup
            label={<strong>Prior Year Total Tax (Form 1040, Line 24)</strong>}
            helperText="Enter prior-year total federal tax to cap payments at 100%/110% of prior year (leave $0 for no prior-year cap)."
            style={{ minWidth: '240px', maxWidth: '340px', marginBottom: 0 }}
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

          <FormGroup
            label={<strong>Prior Year Safe Harbor Cap</strong>}
            helperText="Applies when prior-year total tax is entered above."
            style={{ marginBottom: 0 }}
          >
            <RadioGroup
              onChange={(e) => store.setPriorYearSafeHarborRate(parseFloat(e.currentTarget.value))}
              selectedValue={store.priorYearSafeHarborRate}
            >
              <Radio label="100% of Prior Year Tax (Prior AGI ≤ $150k)" value={1.0} />
              <Radio label="110% of Prior Year Tax (Prior AGI > $150k)" value={1.1} />
            </RadioGroup>
          </FormGroup>
        </div>

        <Callout
          intent={safeHarbor.isPriorYearCapBinding ? 'success' : 'primary'}
          style={{ marginBottom: '20px', fontSize: '0.9em' }}
        >
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '16px', alignItems: 'center', justifyContent: 'space-between' }}>
            <div>
              <strong>90% of Current-Year Tax:</strong>{' '}
              <NumericFormat value={Math.round(safeHarbor.currentYearSafeHarbor)} displayType="text" thousandSeparator={true} prefix="$" />
              {' | '}
              <strong>Prior-Year Safe Harbor ({Math.round(safeHarbor.priorYearSafeHarborRate * 100)}%):</strong>{' '}
              {safeHarbor.priorYearSafeHarbor !== null ? (
                <NumericFormat value={Math.round(safeHarbor.priorYearSafeHarbor)} displayType="text" thousandSeparator={true} prefix="$" />
              ) : (
                <span>Not set</span>
              )}
              {' | '}
              <strong>Required Annual Payment (Line 9):</strong>{' '}
              <NumericFormat value={Math.round(safeHarbor.requiredAnnualPayment)} displayType="text" thousandSeparator={true} prefix="$" />
              {' '}
              (
              <NumericFormat value={Math.round(safeHarbor.regularQuarterlyInstallment)} displayType="text" thousandSeparator={true} prefix="$" />
              /qtr cap)
            </div>
            <Tag intent={safeHarbor.isPriorYearCapBinding ? 'success' : 'primary'} round>
              {safeHarbor.isPriorYearCapBinding
                ? `Prior-Year ${Math.round(safeHarbor.priorYearSafeHarborRate * 100)}% Cap Active`
                : '90% Current-Year Rule Active'}
            </Tag>
          </div>
        </Callout>

        <HTMLTable striped style={{ width: '100%' }}>
          <thead>
            <tr>
              <th>Period</th>
              <th>Annualized Tax</th>
              <th>Cumulative Target</th>
              <th>Withholding Applied</th>
              <th>Required Payment</th>
            </tr>
          </thead>
          <tbody>
            {calculations.map((row, i) => (
              <tr key={i}>
                <td>{row.periodName}</td>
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
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr style={{ borderTop: '2px solid #ccc' }}>
              <td colSpan={4} style={{ textAlign: 'right', fontWeight: 'bold' }}>Total Estimated Payments Required:</td>
              <td style={{ fontWeight: 'bold' }}>
                <NumericFormat value={Math.round(totalRequired)} displayType="text" thousandSeparator={true} prefix="$" />
              </td>
            </tr>
          </tfoot>
        </HTMLTable>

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
          * Uses the IRS Form 2210 Annualized Income Installment Method (Schedule AI). Schedule AI's installment ratios (22.5%, 45%, 67.5%, 90%) already incorporate the 90% current-year safe harbor, and each period's installment is capped by the Form 2210 Line 9 regular installment plus prior carryover (smaller of 90% of current-year tax or 100%/110% of prior-year total tax).
        </div>
      </Card>
    </>
  )
})

export default EstimatedPaymentsTab
