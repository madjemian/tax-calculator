import { Form1040 } from './1040'
import { CONFIG_2026 } from '../config/taxYears/2026'
import type { UserInputStore } from '../stores/UserInputStore'

export class Form1040_2026 extends Form1040 {
  constructor(store: UserInputStore) {
    super(store, CONFIG_2026)
  }
}
