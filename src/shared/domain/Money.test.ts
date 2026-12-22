import { describe, expect, it } from 'vitest'
import { FiscalMonth } from './FiscalMonth'
import { Money } from './Money'

describe('Money', () => {
  it('stores cents as exact integers', () => {
    const money = Money.fromEuros(195.63)

    const cents = money.cents

    expect(cents).toBe(19563)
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
