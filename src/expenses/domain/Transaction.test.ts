import { describe, expect, it } from 'vitest'
import { FiscalMonth } from '../../shared/domain/FiscalMonth'
import { Money } from '../../shared/domain/Money'
import { Transaction } from './Transaction'

describe('Transaction', () => {
  it('requires a positive amount', () => {
    const createTransaction = () => Transaction.create(
      'tx',
      Money.zero(),
      'food',
      FiscalMonth.of(2026, 12),
      new Date(),
      'Lunch',
    )

    expect(createTransaction).toThrow(RangeError)
  })

  it('requires a valid date in the budget period', () => {
    const period = FiscalMonth.of(2026, 12)
    const create = (date: Date) => () => Transaction.create('tx', Money.fromCents(1), 'food', period, date, 'Lunch')

    const invalid = create(new Date('invalid'))
    const wrongMonth = create(new Date('2027-01-01T12:00:00Z'))

    expect(invalid).toThrow(RangeError)
    expect(wrongMonth).toThrow(RangeError)
  })
})
