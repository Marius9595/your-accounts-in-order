import { describe, expect, it } from 'vitest'
import { FiscalMonth } from '../../shared/domain/FiscalMonth'
import { Money } from '../../shared/domain/Money'
import { Account } from '../domain/Account'
import { OpenBudget } from '../domain/OpenBudget'
import { InMemoryAccountBudgetRepository } from '../infrastructure/InMemoryAccountBudgetRepository'
import { InMemoryAccountRepository } from '../infrastructure/InMemoryAccountRepository'
import { InMemoryBudgetRepository } from '../infrastructure/InMemoryBudgetRepository'
import { ManageAccounts } from './ManageAccounts'

describe('ManageAccounts', () => {
  it('creates, edits, archives and reactivates an account in the open budget', async () => {
    const accounts = new InMemoryAccountRepository()
    const budgets = new InMemoryBudgetRepository(accounts)
    const budget = OpenBudget.create(FiscalMonth.of(2026, 12), [], [], [Account.residual('other', 'Other')])
    await budgets.initialize(budget)
    const manage = new ManageAccounts(accounts, new InMemoryAccountBudgetRepository(budgets))

    await manage.createCapped('food', 'Food', Money.fromCents(25000))
    await manage.edit('food', 'Groceries', Money.fromCents(30000))
    await manage.archive('food')
    const archived = await accounts.get('food')
    await manage.reactivate('food')
    const current = await budgets.getCurrent()

    expect(archived?.status).toBe('ARCHIVED')
    expect(current?.accounts.find((account) => account.id === 'food')).toEqual(
      Account.capped('food', 'Groceries', Money.fromCents(30000)),
    )
  })

  it('edits names and limits of several accounts at once and rejects the whole edition if any value is invalid', async () => {
    const accounts = new InMemoryAccountRepository()
    const budgets = new InMemoryBudgetRepository(accounts)
    await budgets.initialize(OpenBudget.create(FiscalMonth.of(2026, 12), [], [], [
      Account.residual('other', 'Other'),
      Account.capped('food', 'Food', Money.fromCents(25000)),
      Account.capped('fuel', 'Fuel', Money.fromCents(10000)),
    ]))
    const manage = new ManageAccounts(accounts, new InMemoryAccountBudgetRepository(budgets))

    await manage.editMany(new Map([
      ['other', { name: 'Misc' }],
      ['food', { name: 'Groceries', limit: Money.fromCents(26000) }],
      ['fuel', { name: 'Fuel', limit: Money.fromCents(11000) }],
    ]))
    const invalid = manage.editMany(new Map([
      ['food', { name: 'Food', limit: Money.fromCents(1) }],
      ['fuel', { name: 'Fuel', limit: Money.fromCents(-1) }],
    ]))

    await expect(invalid).rejects.toThrow(RangeError)
    expect((await budgets.getCurrent())?.accounts).toEqual([
      Account.residual('other', 'Misc'),
      Account.capped('food', 'Groceries', Money.fromCents(26000)),
      Account.capped('fuel', 'Fuel', Money.fromCents(11000)),
    ])
  })

  it('does not save a new name if the new limit is invalid', async () => {
    const accounts = new InMemoryAccountRepository()
    const budgets = new InMemoryBudgetRepository(accounts)
    await budgets.initialize(OpenBudget.create(FiscalMonth.of(2026, 12), [], [], [Account.residual('other', 'Other')]))
    const manage = new ManageAccounts(accounts, new InMemoryAccountBudgetRepository(budgets))
    await manage.createCapped('food', 'Food', Money.fromCents(25000))

    const edit = manage.edit('food', 'Groceries', Money.fromCents(-1))

    await expect(edit).rejects.toThrow(RangeError)
    expect((await accounts.get('food'))?.name).toBe('Food')
    expect((await budgets.getCurrent())?.accounts.find((account) => account.id === 'food')?.name).toBe('Food')
  })
})
