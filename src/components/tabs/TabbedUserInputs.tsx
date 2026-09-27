import { Tabs, Tab } from '@blueprintjs/core'
import { observer } from 'mobx-react-lite'
import { useContext } from 'react'
import { appStoreContext } from '../../stores/stores'
import WorkIncomeTab from './WorkIncomeTab'
import InvestmentIncomeTab from './InvestmentIncomeTab'
import DeductionsTab from './DeductionsTab'
import TaxesPaidTab from './TaxesPaidTab'
import EstimatedPaymentsTab from './EstimatedPaymentsTab'

const TabbedUserInputs = observer(() => {
  const appStore = useContext(appStoreContext)
  const userInputStore = appStore.currentUserInputStore

  return (
    <Tabs id="user-input-tabs" key={appStore.selectedYear} defaultSelectedTabId="work-income">
      <Tab id="work-income" title={<strong>Work Income</strong>} panel={<WorkIncomeTab store={userInputStore} />} />
      <Tab id="investment-income" title={<strong>Investment Income</strong>} panel={<InvestmentIncomeTab store={userInputStore} />} />
      <Tab id="deductions" title={<strong>Deductions & Credits</strong>} panel={<DeductionsTab store={userInputStore} />} />
      <Tab id="taxes-paid" title={<strong>Taxes Paid</strong>} panel={<TaxesPaidTab store={userInputStore} />} />
      <Tab id="estimated-payments" title={<strong>Estimated Payments</strong>} panel={<EstimatedPaymentsTab store={userInputStore} />} />
    </Tabs>
  )
})

export default TabbedUserInputs