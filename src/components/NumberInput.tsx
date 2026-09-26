import { useState, useEffect } from 'react'
import { NumericFormat } from 'react-number-format'
import { InputGroup } from '@blueprintjs/core'

interface NumberInputProps {
  value: number
  changeFunction?: (value: number) => void
  allowNegative?: boolean
}

const NumberInput = ({ value, changeFunction, allowNegative = true }: NumberInputProps) => {
  // Allow string while user is typing intermediate states like "-", "", "-0", or decimals
  const [inputValue, setInputValue] = useState<number | string>(value)

  // Sync internal state when external value prop changes
  useEffect(() => {
    setInputValue(value)
  }, [value])

  const commitChange = () => {
    const parsed = typeof inputValue === 'number' ? inputValue : parseFloat(inputValue)
    const finalValue = isNaN(parsed) ? 0 : parsed
    setInputValue(finalValue)
    changeFunction?.(finalValue)
  }

  return (
    <NumericFormat
      thousandSeparator
      allowNegative={allowNegative}
      customInput={InputGroup}
      value={inputValue}
      onValueChange={(values, sourceInfo) => {
        if (sourceInfo.source === 'event') {
          // If typing incomplete input like "-" or empty string or "-0" or trailing decimal, preserve the string
          if (
            values.value === '' ||
            values.value === '-' ||
            values.value === '-0' ||
            values.value.endsWith('.')
          ) {
            setInputValue(values.value)
          } else {
            setInputValue(values.floatValue ?? 0)
          }
        }
      }}
      onKeyDown={(e) => {
        if (e.key === 'Enter') {
          commitChange()
        }
      }}
      onBlur={() => {
        commitChange()
      }}
    />
  )
}

export default NumberInput