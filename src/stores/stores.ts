import { createContext } from 'react'
import { UserInputStore, type UserInputData } from './UserInputStore'
import { autorun } from 'mobx'
import { AppStore } from './AppStore'
import { Logger } from '../utils/Logger'
import { SUPPORTED_TAX_YEARS, DEFAULT_TAX_YEAR } from '../config/taxYears'

const ACTIVE_YEAR_STORAGE_KEY = 'taxCalculatorActiveYear'

export function loadStoreForYear(year: string): UserInputStore {
  const key = `taxCalculatorData-${year}`
  const dataString = localStorage.getItem(key)
  if (dataString) {
    try {
      const data = JSON.parse(dataString) as UserInputData
      return new UserInputStore(data, year)
    } catch (error) {
      Logger.error(`Failed to parse user input data from localStorage[${key}]:`, error)
      localStorage.setItem(`errorUserInputData-${year}`, dataString)
      return new UserInputStore(undefined, year)
    }
  }
  return new UserInputStore(undefined, year)
}

const savedActiveYear = localStorage.getItem(ACTIVE_YEAR_STORAGE_KEY)
const initialYear = (savedActiveYear && (SUPPORTED_TAX_YEARS as readonly string[]).includes(savedActiveYear))
  ? savedActiveYear
  : DEFAULT_TAX_YEAR

const appStore = new AppStore(undefined, initialYear)

// Pre-load all supported years
for (const year of SUPPORTED_TAX_YEARS) {
  const store = loadStoreForYear(year)
  appStore.registerUserInputStore(year, store)
}

export const appStoreContext = createContext(appStore)

// Provided for backward compatibility
export const userInputStoreContext = createContext(appStore.currentUserInputStore)

// Auto-save active year
autorun(() => {
  const activeYear = appStore.selectedYear
  localStorage.setItem(ACTIVE_YEAR_STORAGE_KEY, activeYear)
})

// Auto-save each year's data when changed
for (const year of SUPPORTED_TAX_YEARS) {
  const store = appStore.getUserInputStore(year)
  autorun(() => {
    const serializedData = store.serialize()
    const key = `taxCalculatorData-${year}`
    localStorage.setItem(key, JSON.stringify(serializedData))
    Logger.log(`User input data saved to localStorage[${key}]:`, serializedData)
  })
}

