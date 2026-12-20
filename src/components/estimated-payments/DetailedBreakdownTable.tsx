import { HTMLTable } from '@blueprintjs/core'
import { NumericFormat } from 'react-number-format'
import { INSTALLMENT_RATIOS, type ScheduleAICalculationResult } from '../../taxforms/ScheduleAI'

interface DetailedBreakdownTableProps {
  calculations: ScheduleAICalculationResult[]
}

export function DetailedBreakdownTable({ calculations }: DetailedBreakdownTableProps) {
  return (
    <div style={{ marginTop: '10px', overflowX: 'auto' }}>
      <HTMLTable bordered compact style={{ width: '100%', fontSize: '0.85em' }}>
        <thead>
          <tr style={{ backgroundColor: '#f5f8fa' }}>
            <th style={{ width: '34%' }}>Calculation Step</th>
            <th style={{ width: '16.5%' }}>Period 1 (3mo)</th>
            <th style={{ width: '16.5%' }}>Period 2 (5mo)</th>
            <th style={{ width: '16.5%' }}>Period 3 (8mo)</th>
            <th style={{ width: '16.5%' }}>Period 4 (12mo)</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td><strong>(1) Period W2 Income</strong></td>
            {calculations.map((c, i) => (
              <td key={i}>
                <NumericFormat
                  value={Math.round(c.periodW2)}
                  displayType="text"
                  thousandSeparator={true}
                  prefix="$"
                />
              </td>
            ))}
          </tr>
          <tr>
            <td><strong>(2) Period Business Profit</strong></td>
            {calculations.map((c, i) => (
              <td key={i}>
                <NumericFormat
                  value={Math.round(c.periodBusinessProfit)}
                  displayType="text"
                  thousandSeparator={true}
                  prefix="$"
                />
              </td>
            ))}
          </tr>
          <tr>
            <td><strong>(3) Period Investment Income</strong></td>
            {calculations.map((c, i) => (
              <td key={i}>
                <NumericFormat
                  value={Math.round(c.periodInvestment)}
                  displayType="text"
                  thousandSeparator={true}
                  prefix="$"
                />
              </td>
            ))}
          </tr>
          <tr>
            <td><strong>(4) Period Options Income</strong></td>
            {calculations.map((c, i) => (
              <td key={i}>
                <NumericFormat
                  value={Math.round(c.periodOptions)}
                  displayType="text"
                  thousandSeparator={true}
                  prefix="$"
                />
              </td>
            ))}
          </tr>
          <tr>
            <td><strong>(5) Period Roth Conversions</strong></td>
            {calculations.map((c, i) => (
              <td key={i}>
                <NumericFormat
                  value={Math.round(c.periodRothConversions)}
                  displayType="text"
                  thousandSeparator={true}
                  prefix="$"
                />
              </td>
            ))}
          </tr>
          <tr style={{ borderTop: '1px solid #ddd' }}>
            <td><strong>(6) Total Period Income (1+2+3+4+5)</strong></td>
            {calculations.map((c, i) => (
              <td key={i}>
                <strong>
                  <NumericFormat
                    value={Math.round(c.totalPeriodIncome)}
                    displayType="text"
                    thousandSeparator={true}
                    prefix="$"
                  />
                </strong>
              </td>
            ))}
          </tr>
          <tr>
            <td><strong>(7) Annualization Factor</strong></td>
            {calculations.map((c, i) => (
              <td key={i}>x {c.annualizationFactor}</td>
            ))}
          </tr>
          <tr style={{ borderTop: '1px solid #ddd' }}>
            <td><strong>(8) Annualized Gross Income (6 x 7)</strong></td>
            {calculations.map((c, i) => (
              <td key={i}>
                <NumericFormat
                  value={Math.round(c.annualizedGross)}
                  displayType="text"
                  thousandSeparator={true}
                  prefix="$"
                />
              </td>
            ))}
          </tr>
          <tr>
            <td><strong>(9) Less: Annual Adjustments</strong></td>
            {calculations.map((c, i) => (
              <td key={i} style={{ color: '#d32f2f' }}>
                (
                <NumericFormat
                  value={Math.round(c.annualizedGross - c.annualizedAGI)}
                  displayType="text"
                  thousandSeparator={true}
                  prefix="$"
                />
                )
              </td>
            ))}
          </tr>
          <tr>
            <td><strong>(10) Annualized AGI (8 - 9)</strong></td>
            {calculations.map((c, i) => (
              <td key={i}>
                <NumericFormat
                  value={Math.round(c.annualizedAGI)}
                  displayType="text"
                  thousandSeparator={true}
                  prefix="$"
                />
              </td>
            ))}
          </tr>
          <tr>
            <td><strong>(11) Annualized Tax (Line 19)</strong></td>
            {calculations.map((c, i) => (
              <td key={i}>
                <NumericFormat
                  value={Math.round(c.annualizedTax)}
                  displayType="text"
                  thousandSeparator={true}
                  prefix="$"
                />
              </td>
            ))}
          </tr>
          <tr>
            <td><strong>(12) Installment Ratio (Line 20 — 90% rule)</strong></td>
            {INSTALLMENT_RATIOS.map((r, i) => (
              <td key={i}>{r * 100}%</td>
            ))}
          </tr>
          <tr>
            <td><strong>(13) Annualized Cumulative Tax (Line 21 = 11 x 12)</strong></td>
            {calculations.map((c, i) => (
              <td key={i}>
                <NumericFormat
                  value={Math.round(c.annualizedCumulativeTax)}
                  displayType="text"
                  thousandSeparator={true}
                  prefix="$"
                />
              </td>
            ))}
          </tr>
          <tr>
            <td><strong>(14) Annualized Installment (Line 23)</strong></td>
            {calculations.map((c, i) => (
              <td key={i}>
                <NumericFormat
                  value={Math.round(c.annualizedInstallment)}
                  displayType="text"
                  thousandSeparator={true}
                  prefix="$"
                />
              </td>
            ))}
          </tr>
          <tr>
            <td><strong>(15) Safe Harbor Cap + Carryover (Line 26)</strong></td>
            {calculations.map((c, i) => (
              <td key={i}>
                <NumericFormat
                  value={Math.round(c.regularInstallmentCap)}
                  displayType="text"
                  thousandSeparator={true}
                  prefix="$"
                />
              </td>
            ))}
          </tr>
          <tr>
            <td><strong>(16) Required Installment (Line 27 = min(14, 15))</strong></td>
            {calculations.map((c, i) => (
              <td key={i}>
                <strong>
                  <NumericFormat
                    value={Math.round(c.requiredInstallment)}
                    displayType="text"
                    thousandSeparator={true}
                    prefix="$"
                  />
                </strong>
              </td>
            ))}
          </tr>
          <tr style={{ backgroundColor: '#fff9e6' }}>
            <td><strong>(17) Cumulative Target (Sum of Line 27)</strong></td>
            {calculations.map((c, i) => (
              <td key={i}>
                <strong>
                  <NumericFormat
                    value={Math.round(c.cumulativeTarget)}
                    displayType="text"
                    thousandSeparator={true}
                    prefix="$"
                  />
                </strong>
              </td>
            ))}
          </tr>
          <tr>
            <td><strong>(18) Cumulative Withholding Applied</strong></td>
            {calculations.map((c, i) => (
              <td key={i}>
                <NumericFormat
                  value={Math.round(c.withholdingDeemedPaid)}
                  displayType="text"
                  thousandSeparator={true}
                  prefix="$"
                />
              </td>
            ))}
          </tr>
          <tr style={{ backgroundColor: '#eef6fc' }}>
            <td><strong>(19) Required Estimated Payment</strong></td>
            {calculations.map((c, i) => (
              <td key={i} style={{ fontWeight: 'bold', color: '#106ba3' }}>
                <NumericFormat
                  value={Math.round(c.requiredPayment)}
                  displayType="text"
                  thousandSeparator={true}
                  prefix="$"
                />
              </td>
            ))}
          </tr>
        </tbody>
      </HTMLTable>
    </div>
  )
}
