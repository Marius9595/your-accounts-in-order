import { describe, expect, it } from 'vitest'
import { Money } from '../../shared/domain/Money'
import { FixedObligation } from './FixedObligation'

describe('FixedObligation', () => {
  it('classifies recurring obligations as fixed', () => {
    const obligation = FixedObligation.recurring(
      'rent',
      'Rent',
      Money.fromEuros(800),
    )

    const horizon = obligation.horizon()

    expect(horizon).toBe('FIXED')
  })

  it('classifies installments by remaining payments', () => {
    const shortTerm = FixedObligation.installment('short', 'Short', Money.fromEuros(50), 6)
    const mediumTerm = FixedObligation.installment('medium', 'Medium', Money.fromEuros(50), 7)
    const longTerm = FixedObligation.installment('long', 'Long', Money.fromEuros(50), 25)

    const horizons = [
      shortTerm.horizon(),
      mediumTerm.horizon(),
      longTerm.horizon(),
    ]

    expect(horizons).toEqual(['SHORT_TERM', 'MEDIUM_TERM', 'LONG_TERM'])
  })

  it('rejects invalid installment counts in the factory', () => {
    const createInvalidInstallment = () => FixedObligation.installment(
      'loan',
      'Loan',
      Money.fromEuros(100),
      0,
    )

    expect(createInvalidInstallment).toThrow(RangeError)
  })

  it('rejects installments whose remaining liability exceeds the supported money range', () => {
    const createOversizedInstallment = () => FixedObligation.installment(
      'loan', 'Loan', Money.fromCents(Number.MAX_SAFE_INTEGER), 2,
    )

    expect(createOversizedInstallment).toThrow(RangeError)
  })

  it('toggles settlement without mutating the original obligation', () => {
    const obligation = FixedObligation.recurring(
      'rent',
      'Rent',
      Money.fromEuros(800),
    )

    const paid = obligation.toggleSettlement()

    expect(obligation.isPaid).toBe(false)
    expect(paid.isPaid).toBe(true)
  })
})
