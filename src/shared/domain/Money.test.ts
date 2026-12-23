import { describe, expect, it } from 'vitest'
import { FiscalMonth } from './FiscalMonth'
import { Money } from './Money'

describe('Money', () => {
  it('stores cents as exact integers', () => {
    const money = Money.fromEuros(237.18)

    const cents = money.cents

    expect(cents).toBe(23718)
  })

  it('performs exact arithmetic', () => {
    const amount = Money.fromCents(100)

    const result = amount.add(Money.fromCents(35)).subtract(Money.fromCents(5))

    expect(result.cents).toBe(130)
  })

  it('rejects unsafe integer cents', () => {
    const unsafeCents = Number.MAX_SAFE_INTEGER + 1

    const createMoney = () => Money.fromCents(unsafeCents)

    expect(createMoney).toThrow(RangeError)
  })

  it('parses decimal amounts without floating point arithmetic', () => {
    const text = '1328,57'

    const amount = Money.fromDecimal(text)

    expect(amount.cents).toBe(132857)
    expect(amount.toDecimal()).toBe('1328.57')
  })

  it('rejects extra precision and amounts outside the safe integer range', () => {
    const excessivePrecision = () => Money.fromDecimal('0.001')
    const excessiveAmount = () => Money.fromDecimal('90071992547409.92')

    expect(excessivePrecision).toThrow(RangeError)
    expect(excessiveAmount).toThrow(RangeError)
  })
})

describe('FiscalMonth', () => {
  it('crosses year boundaries', () => {
    const december = FiscalMonth.of(2026, 12)

    const nextMonth = december.next()

    expect(nextMonth.toKey()).toBe('2027-01')
  })

  it('parses strict keys', () => {
    const parseInvalidMonth = () => FiscalMonth.fromKey('2026-13')

    expect(parseInvalidMonth).toThrow(RangeError)
  })
})
