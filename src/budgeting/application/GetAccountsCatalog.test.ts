import { describe, expect, it } from 'vitest'
import { FiscalMonth } from '../../shared/domain/FiscalMonth'
import { Money } from '../../shared/domain/Money'
import { Transaction } from '../../expenses/domain/Transaction'
import { InMemoryExpenseRepository } from '../../expenses/infrastructure/InMemoryExpenseRepository'
import { Account } from '../domain/Account'
import { Income } from '../domain/Income'
import { OpenBudget } from '../domain/OpenBudget'
import { InMemoryAccountOrderRepository } from '../infrastructure/InMemoryAccountOrderRepository'
import { InMemoryAccountRepository } from '../infrastructure/InMemoryAccountRepository'
import { InMemoryBudgetRepository } from '../infrastructure/InMemoryBudgetRepository'
import { GetAccountsCatalog } from './GetAccountsCatalog'
import { ReorderAccounts } from './ReorderAccounts'

async function catalogFixture(orders = new InMemoryAccountOrderRepository()) {
  const period = FiscalMonth.of(2026, 12)
  const accounts = new InMemoryAccountRepository()
  const budgets = new InMemoryBudgetRepository(accounts)
  const expenses = new InMemoryExpenseRepository()
  await budgets.initialize(OpenBudget.create(
    period,
    [Income.create('salary', 'Salary', Money.fromCents(100000))],
    [],
    [
      Account.residual('other', 'Other'),
      Account.capped('food', 'Food', Money.fromCents(30000)),
      Account.capped('fuel', 'Fuel', Money.fromCents(20000)),
      Account.capped('old', 'Old', Money.fromCents(5000), 'ARCHIVED'),
    ],
  ))
  await expenses.save(Transaction.create('food-expense', Money.fromCents(33000), 'food', period, new Date('2026-12-10T12:00:00Z'), 'Food'))
  await expenses.save(Transaction.create('fuel-expense', Money.fromCents(5000), 'fuel', period, new Date('2026-12-11T12:00:00Z'), 'Fuel'))
  return new GetAccountsCatalog(budgets, accounts, expenses, orders)
}

describe('GetAccountsCatalog', () => {
  it('returns nothing when there is no open budget', async () => {
    const catalog = new GetAccountsCatalog(new InMemoryBudgetRepository(), new InMemoryAccountRepository(), new InMemoryExpenseRepository(), new InMemoryAccountOrderRepository())

    const result = await catalog.execute()

    expect(result).toBeNull()
  })

  it('lists every account with the open month figures of the active ones', async () => {
    const catalog = await catalogFixture()

    const result = await catalog.execute()

    expect(result?.initialAvailable.cents).toBe(100000)
    expect(result?.rows.map((row) => [row.account.id, row.figures?.balance.cents ?? null])).toEqual([
      ['other', 50000],
      ['food', -3000],
      ['fuel', 15000],
      ['old', null],
    ])
    expect(result?.rows.find((row) => row.account.id === 'food')?.figures?.progress).toBe(100)
  })

  it('previews the whole distribution and the account figures without saving it', async () => {
    const catalog = await catalogFixture()
    const result = await catalog.execute()

    const balanced = result?.preview(new Map([['food', Money.fromCents(40000)]]))
    const exceeded = result?.preview(new Map([['food', Money.fromCents(90000)]]))
    const reloaded = await catalog.execute()

    expect(balanced).toMatchObject({ assigned: Money.fromCents(60000), residual: Money.fromCents(40000), overAllocated: false, assignedShare: 60 })
    expect(balanced?.rows.map((row) => [row.account.id, row.figures?.balance.cents ?? null])).toEqual([
      ['other', 40000],
      ['food', 7000],
      ['fuel', 15000],
      ['old', null],
    ])
    expect(exceeded).toMatchObject({ residual: Money.fromCents(-10000), overAllocated: true, assignedShare: 100 })
    expect(reloaded?.rows[0].figures?.allocated.cents).toBe(50000)
  })

  it('lists accounts in the order chosen by the user, keeping archived ones last', async () => {
    const orders = new InMemoryAccountOrderRepository()
    const catalog = await catalogFixture(orders)
    await new ReorderAccounts(orders).execute(['old', 'fuel', 'other'])

    const result = await catalog.execute()

    expect(result?.rows.map((row) => row.account.id)).toEqual(['fuel', 'other', 'food', 'old'])
  })
})
