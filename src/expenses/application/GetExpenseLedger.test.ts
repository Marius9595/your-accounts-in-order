import { describe, expect, it } from 'vitest'
import { FiscalMonth } from '../../shared/domain/FiscalMonth'
import { Money } from '../../shared/domain/Money'
import { Account } from '../../budgeting/domain/Account'
import { OpenBudget } from '../../budgeting/domain/OpenBudget'
import { InMemoryAccountRepository } from '../../budgeting/infrastructure/InMemoryAccountRepository'
import { InMemoryBudgetRepository } from '../../budgeting/infrastructure/InMemoryBudgetRepository'
import { Transaction } from '../domain/Transaction'
import { InMemoryExpenseRepository } from '../infrastructure/InMemoryExpenseRepository'
import { GetExpenseLedger } from './GetExpenseLedger'

describe('GetExpenseLedger', () => {
  it('searches all periods and uses snapshot names while only the open month is editable', async () => {
    const accounts = new InMemoryAccountRepository()
    const budgets = new InMemoryBudgetRepository(accounts)
    const expenses = new InMemoryExpenseRepository()
    const december = FiscalMonth.of(2026, 12)
    const january = december.next()
    const previous = OpenBudget.create(december, [], [], [Account.residual('other'), Account.capped('food', 'Old name', Money.zero())])
    const current = OpenBudget.create(january, [], [], [Account.residual('other'), Account.capped('food', 'New name', Money.zero())])
    await budgets.initialize(current)
    await budgets.saveClosed(previous.close([], new Date('2026-12-31T12:00:00Z')).budget)
    await expenses.save(Transaction.create('old', Money.fromCents(100), 'food', december, new Date('2026-12-10T12:00:00Z'), 'Lunch'))
    await expenses.save(Transaction.create('new', Money.fromCents(200), 'food', january, new Date('2027-01-10T12:00:00Z'), 'Lunch again'))
    const ledger = new GetExpenseLedger(budgets, accounts, expenses)

    const all = await ledger.execute('lunch', 'food', 'all')
    const open = await ledger.execute('lunch', 'food', 'current')
    const noMatches = await ledger.execute('missing', undefined, 'all')

    expect(all.entries.map((entry) => [entry.transaction.id, entry.accountName, entry.editable])).toEqual([
      ['new', 'New name', true],
      ['old', 'Old name', false],
    ])
    expect(open.entries.map((entry) => entry.transaction.id)).toEqual(['new'])
    expect(noMatches.entries).toEqual([])
  })

  it('totals the matching expenses overall and per calendar day', async () => {
    const accounts = new InMemoryAccountRepository()
    const budgets = new InMemoryBudgetRepository(accounts)
    const expenses = new InMemoryExpenseRepository()
    const period = FiscalMonth.of(2026, 12)
    await budgets.initialize(OpenBudget.create(period, [], [], [Account.residual('other')]))
    await expenses.save(Transaction.create('a', Money.fromCents(1000), 'other', period, new Date('2026-12-21T12:00:00Z'), 'Pharmacy'))
    await expenses.save(Transaction.create('b', Money.fromCents(250), 'other', period, new Date('2026-12-21T12:00:00Z'), 'Bread'))
    await expenses.save(Transaction.create('c', Money.fromCents(4000), 'other', period, new Date('2026-12-19T12:00:00Z'), 'Market'))
    const ledger = new GetExpenseLedger(budgets, accounts, expenses)

    const result = await ledger.execute('', undefined, 'current')

    expect(result.total.cents).toBe(5250)
    expect(result.days.map((day) => [day.date, day.total.cents, day.entries.length])).toEqual([
      ['2026-12-21', 1250, 2],
      ['2026-12-19', 4000, 1],
    ])
  })

  it('does not present orphaned or closed expenses as editable without an open budget', async () => {
    const accounts = new InMemoryAccountRepository()
    const budgets = new InMemoryBudgetRepository(accounts)
    const expenses = new InMemoryExpenseRepository()
    const period = FiscalMonth.of(2026, 12)
    await expenses.save(Transaction.create('orphan', Money.fromCents(100), 'missing', period, new Date('2026-12-10T12:00:00Z'), 'Lunch'))
    const ledger = new GetExpenseLedger(budgets, accounts, expenses)

    const result = await ledger.execute('', undefined, 'all')
    const current = await ledger.execute('', undefined, 'current')

    expect(result.entries[0].editable).toBe(false)
    expect(result.entries[0].accountName).toBeNull()
    expect(current.entries).toEqual([])
  })
})
