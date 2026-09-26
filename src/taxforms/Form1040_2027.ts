import { Form1040 } from './1040'
import { CONFIG_2027 } from '../config/taxYears/2027'
import type { UserInputStore } from '../stores/UserInputStore'

export class Form1040_2027 extends Form1040 {
  constructor(store: UserInputStore) {
    super(store, CONFIG_2027)
  }
}
