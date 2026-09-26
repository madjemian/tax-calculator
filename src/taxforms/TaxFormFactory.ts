import { Form1040 } from './1040'
import { Form1040_2026 } from './Form1040_2026'
import { Form1040_2027 } from './Form1040_2027'
import { CaliforniaTax } from './CaliforniaTax'
import { CaliforniaTax_2026 } from './CaliforniaTax_2026'
import { CaliforniaTax_2027 } from './CaliforniaTax_2027'
import type { UserInputStore } from '../stores/UserInputStore'

export class TaxFormFactory {
  static createForm1040(year: string, store: UserInputStore): Form1040 {
    switch (year) {
      case '2027':
        return new Form1040_2027(store)
      case '2026':
      default:
        return new Form1040_2026(store)
    }
  }

  static createCaliforniaTax(year: string, store: UserInputStore): CaliforniaTax {
    switch (year) {
      case '2027':
        return new CaliforniaTax_2027(store)
      case '2026':
      default:
        return new CaliforniaTax_2026(store)
    }
  }
}
