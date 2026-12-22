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
})
