import { CaliforniaTax } from './CaliforniaTax'
import { CONFIG_2026 } from '../config/taxYears/2026'
import type { UserInputStore } from '../stores/UserInputStore'

export class CaliforniaTax_2026 extends CaliforniaTax {
  constructor(store: UserInputStore) {
    super(store, CONFIG_2026.california)
  }
}
