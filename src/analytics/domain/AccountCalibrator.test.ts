import { describe, expect, it } from 'vitest'
import { Money } from '../../shared/domain/Money'
import { AccountCalibrator } from './AccountCalibrator'

describe('AccountCalibrator', () => {
  it('calculates the average exactly when the sum of months exceeds the safe integer range', () => {
    const accounts = [{ id: 'food', name: 'Food', allocated: Money.zero() }]
    const maximum = Money.fromCents(Number.MAX_SAFE_INTEGER)
    const months = [
      { activeAccountIds: ['food'], expenses: [{ accountId: 'food', amount: maximum }] },
      { activeAccountIds: ['food'], expenses: [{ accountId: 'food', amount: maximum }] },
    ]

    const result = AccountCalibrator.calculate(accounts, months)

    expect(result[0].averageSpent?.cents).toBe(Number.MAX_SAFE_INTEGER)
    expect(result[0].monthsObserved).toBe(2)
  })
})
