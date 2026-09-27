import { Card, H3, H4, FormGroup, HTMLTable, Tag, Intent } from '@blueprintjs/core'
import { observer } from 'mobx-react-lite'
import { useContext } from 'react'
import NumberInput from '../NumberInput'
import { NumericFormat } from 'react-number-format'
import type { UserInputStore } from '../../stores/UserInputStore'
import { appStoreContext } from '../../stores/stores'

const DeductionsTab = observer((props: { store: UserInputStore }) => {
  const { store } = props
  const appStore = useContext(appStoreContext)
  
  const phaseoutPercent = Math.round(appStore.educationCreditPhaseoutRatio * 100)
  const isPhasedOut = appStore.educationCreditPhaseoutRatio <= 0
  const isPartiallyPhasedOut = appStore.educationCreditPhaseoutRatio > 0 && appStore.educationCreditPhaseoutRatio < 1.0

  return (
    <>
      <H3>Income Deductions</H3>
      <div style={{ marginBottom: '24px' }}>
        <Card style={{ marginBottom: '16px' }}>
          <div style={{ display: 'flex', gap: '20px', flexWrap: 'wrap' }}>
            <FormGroup label={<strong>HSA Contribution</strong>} style={{ minWidth: '200px' }}>
              <NumberInput value={store.hsaContribution} changeFunction={store.setHsaContribution.bind(store)} />
            </FormGroup>
            <FormGroup label={<strong>401k Contribution</strong>} style={{ minWidth: '200px' }}>
              <NumberInput value={store._401kContribution} changeFunction={store.set401kContribution.bind(store)} />
            </FormGroup>
            <FormGroup label={<strong>403b Contribution</strong>} style={{ minWidth: '200px' }}>
              <NumberInput value={store._403bContribution} changeFunction={store.set403bContribution.bind(store)} />
            </FormGroup>
          </div>
        </Card>
        
        <Card style={{ backgroundColor: '#f5f5f5' }}>
          <FormGroup label={<strong>Total Deductions</strong>} style={{ minWidth: '200px' }}>
            <div className="bp4-input-group">
                <NumericFormat 
                    className="bp4-input"
                    value={Math.round(store.totalDeductions)} 
                    displayType={'text'} 
                    thousandSeparator={true} 
                    prefix={'$'} 
                    style={{ fontSize: '1.2em', fontWeight: 'bold' }}
                />
            </div>
          </FormGroup>
        </Card>
      </div>

      <H3>Tax Credits</H3>
      <div>
        <Card style={{ marginBottom: '16px' }}>
          <H4 style={{ marginTop: 0 }}>Education Credit (Form 8863 - Lifetime Learning Credit)</H4>
          <p style={{ color: '#5c7080', fontSize: '0.9em', marginBottom: '16px' }}>
            Applies to qualified graduate and undergraduate tuition and enrollment fees. The credit is 20% of up to $10,000 of expenses (max $2,000/year). Phase-out begins at $160,000 MAGI and fully phases out at $180,000 MAGI (Married Filing Jointly).
          </p>

          <FormGroup 
            label={<strong>Qualified Education Expenses (Tuition & Fees)</strong>} 
            helperText="Enter tuition and required fees paid in the tax year (capped at $10,000)."
            style={{ maxWidth: '320px', marginBottom: '20px' }}
          >
            <NumberInput 
              value={store.qualifiedEducationExpenses} 
              changeFunction={store.setQualifiedEducationExpenses.bind(store)} 
            />
          </FormGroup>

          {store.qualifiedEducationExpenses > 0 ? (
            <div style={{ backgroundColor: '#f8f9fa', padding: '16px', borderRadius: '4px', border: '1px solid #e1e8ed' }}>
              <HTMLTable compact style={{ width: '100%', marginBottom: '12px' }}>
                <tbody>
                  <tr>
                    <td style={{ width: '55%' }}><strong>Allowable Expenses (Line 10, max $10,000)</strong></td>
                    <td style={{ width: '45%' }}>
                      <NumericFormat 
                        value={Math.min(store.qualifiedEducationExpenses, 10000)} 
                        displayType={'text'} 
                        thousandSeparator={true} 
                        prefix={'$'} 
                      />
                    </td>
                  </tr>
                  <tr>
                    <td><strong>Tentative Credit (20% - Line 11)</strong></td>
                    <td>
                      <NumericFormat 
                        value={Math.round(Math.min(store.qualifiedEducationExpenses, 10000) * 0.2)} 
                        displayType={'text'} 
                        thousandSeparator={true} 
                        prefix={'$'} 
                      />
                    </td>
                  </tr>
                  <tr>
                    <td><strong>MAGI Phase-out Status (Lines 12–16)</strong></td>
                    <td>
                      {isPhasedOut ? (
                        <Tag intent={Intent.DANGER} round>Phased Out (0%)</Tag>
                      ) : isPartiallyPhasedOut ? (
                        <Tag intent={Intent.WARNING} round>{phaseoutPercent}% Allowed</Tag>
                      ) : (
                        <Tag intent={Intent.SUCCESS} round>100% Eligible</Tag>
                      )}
                      <span style={{ fontSize: '0.85em', color: '#5c7080', marginLeft: '8px' }}>
                        (MAGI: <NumericFormat value={appStore.magi} displayType={'text'} thousandSeparator={true} prefix={'$'} />)
                      </span>
                    </td>
                  </tr>
                  <tr>
                    <td><strong>Tentative Credit after Phase-out (Line 17)</strong></td>
                    <td>
                      <NumericFormat 
                        value={appStore.tentativeLifetimeLearningCredit} 
                        displayType={'text'} 
                        thousandSeparator={true} 
                        prefix={'$'} 
                        style={{ fontWeight: 'bold' }}
                      />
                    </td>
                  </tr>
                  <tr style={{ borderTop: '2px solid #ddd' }}>
                    <td><strong>Credit Applied to Federal Tax (Line 19)</strong></td>
                    <td>
                      <NumericFormat 
                        value={appStore.lifetimeLearningCredit} 
                        displayType={'text'} 
                        thousandSeparator={true} 
                        prefix={'$'} 
                        style={{ fontSize: '1.1em', fontWeight: 'bold', color: appStore.lifetimeLearningCredit > 0 ? '#0f9960' : 'inherit' }}
                      />
                    </td>
                  </tr>
                </tbody>
              </HTMLTable>
              <div style={{ fontSize: '0.85em', color: '#5c7080' }}>
                * Nonrefundable credit (capped by federal tax liability). Lifetime Learning Credit reduces federal tax only and is not deductible on California state returns.
              </div>
            </div>
          ) : (
            <div style={{ fontSize: '0.9em', color: '#738694', fontStyle: 'italic' }}>
              Enter your graduate school tuition and required fees above to calculate your Lifetime Learning Credit.
            </div>
          )}
        </Card>
      </div>
    </>
  )
})

export default DeductionsTab