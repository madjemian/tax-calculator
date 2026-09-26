import { CaliforniaTax } from './CaliforniaTax'
import { CONFIG_2027 } from '../config/taxYears/2027'
import type { UserInputStore } from '../stores/UserInputStore'

export class CaliforniaTax_2027 extends CaliforniaTax {
  constructor(store: UserInputStore) {
    super(store, CONFIG_2027.california)
  }
}
