import { observer } from 'mobx-react-lite'
import { useContext, useState } from 'react'
import { H2, HTMLSelect, Button, Intent, Tag } from '@blueprintjs/core'
import { appStoreContext } from './stores/stores'
import { SUPPORTED_TAX_YEARS } from './config/taxYears'
import TabbedUserInputs from './components/tabs/TabbedUserInputs'
import InputSummary from './components/InputSummary'
import Calculated from './components/Calculated'

const App = observer(() => {
  const appStore = useContext(appStoreContext)
  const [rolloverNotice, setRolloverNotice] = useState<string | null>(null)

  const handleRollover = () => {
    const confirmed = window.confirm(
      'Rollover from 2026:\n\n' +
      'This will copy your employer names, business client names, days in CA, and deduction settings from 2026 into 2027 with income amounts reset to $0.\n\n' +
      'Do you want to proceed?'
    )
    if (confirmed) {
      appStore.rolloverFromPriorYear('2026', false)
      setRolloverNotice('Successfully copied structure from 2026!')
      setTimeout(() => setRolloverNotice(null), 4000)
    }
  }

  return (
    <div style={{ padding: '1.5em 2em', maxWidth: '1440px', margin: '0 auto' }}>
      {/* Top Header & Year Switcher */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: '12px 20px',
        marginBottom: '20px',
        backgroundColor: '#f5f8fa',
        borderRadius: '8px',
        border: '1px solid #d8e1e8',
        boxShadow: '0 1px 3px rgba(0,0,0,0.05)'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <H2 style={{ margin: 0, fontSize: '1.4em', color: '#182026' }}>Personal Tax Planner</H2>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontSize: '0.9em', fontWeight: 600, color: '#5c7080' }}>TAX YEAR:</span>
            <HTMLSelect
              value={appStore.selectedYear}
              onChange={(e) => appStore.setTaxYear(e.target.value)}
              options={SUPPORTED_TAX_YEARS.map(y => ({ label: `${y} Tax Year`, value: y }))}
              style={{ fontWeight: 600, fontSize: '1em' }}
            />
          </div>
          {appStore.selectedYear === '2027' && (
            <Tag intent="primary" minimal>Planning Mode</Tag>
          )}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          {rolloverNotice && (
            <Tag intent="success" round>{rolloverNotice}</Tag>
          )}
          {appStore.selectedYear === '2027' && (
            <Button
              icon="duplicate"
              intent={Intent.PRIMARY}
              outlined
              text="Rollover from 2026"
              title="Copy W-2/1099 structure and deduction settings from 2026"
              onClick={handleRollover}
            />
          )}
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '280px 1fr 280px', gap: '20px', alignItems: 'start' }}>
        <div>
          <InputSummary />
        </div>
        <div>
          <TabbedUserInputs />
        </div>
        <div>
          <Calculated />
        </div>
      </div>
    </div>
  )
})

export default App
