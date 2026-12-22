import { describe, expect, it } from 'vitest'
import { Money } from '../../shared/domain/Money'
import { Account } from './Account'

describe('Account', () => {
  it('keeps the savings account active while allowing its name and limit to change', () => {
    const savings = Account.savings('savings', 'Savings', Money.zero())

    const updated = savings.rename('Emergency savings').withLimit(Money.fromCents(25000))
    const archiveSavings = () => updated.archive()

    expect(updated.isSavings).toBe(true)
    expect(updated.name).toBe('Emergency savings')
    expect(updated.allocation).toEqual({ kind: 'CAPPED', limit: Money.fromCents(25000) })
    expect(archiveSavings).toThrow()
  })

  it('cannot archive the residual account', () => {
    const residual = Account.residual('residual')

    const archiveResidual = () => residual.archive()

    expect(archiveResidual).toThrow('residual account cannot be archived')
  })

  it('archives and reactivates capped accounts', () => {
    const account = Account.capped('food', 'Food', Money.fromEuros(300))

    const archived = account.archive()
    const reactivated = archived.reactivate()

    expect(archived.status).toBe('ARCHIVED')
    expect(reactivated.status).toBe('ACTIVE')
  })

  it('validates account names in factories and mutations', () => {
    const account = Account.capped('food', 'Food', Money.fromEuros(300))

    const createInvalidAccount = () => Account.capped('food', ' ', Money.fromEuros(300))
    const renameWithoutName = () => account.rename(' ')

    expect(createInvalidAccount).toThrow(RangeError)
    expect(renameWithoutName).toThrow(RangeError)
  })

  it('rejects negative limits on creation and updates', () => {
    const account = Account.capped('food', 'Food', Money.fromCents(0))
    const negative = Money.fromCents(-1)

    const createNegative = () => Account.capped('other', 'Other', negative)
    const updateNegative = () => account.withLimit(negative)

    expect(createNegative).toThrow(RangeError)
    expect(updateNegative).toThrow(RangeError)
  })
})
