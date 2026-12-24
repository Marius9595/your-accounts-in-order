import { describe, expect, it } from 'vitest'
import { FiscalMonth } from '../../shared/domain/FiscalMonth'
import { Money } from '../../shared/domain/Money'
import { InMemoryExpenseRepository } from '../infrastructure/InMemoryExpenseRepository'
import { InMemoryExpenseEntryRepository } from '../infrastructure/InMemoryExpenseEntryRepository'
import { InMemoryBudgetRepository } from '../../budgeting/infrastructure/InMemoryBudgetRepository'
import { OpenBudget } from '../../budgeting/domain/OpenBudget'
import { Account } from '../../budgeting/domain/Account'
import { Income } from '../../budgeting/domain/Income'
import { GetDashboard } from '../../budgeting/application/GetDashboard'
import { InMemoryBankBufferRepository } from '../../budgeting/infrastructure/InMemoryBankBufferRepository'
import { InMemoryAccountOrderRepository } from '../../budgeting/infrastructure/InMemoryAccountOrderRepository'
import { RegisterExpense } from './RegisterExpense'
import { UpdateExpense } from './UpdateExpense'
import { DeleteExpense } from './DeleteExpense'
import { SearchExpenses } from './SearchExpenses'

describe('Expense use cases', () => {
  it('immediately reflects a registered expense in the account, available amount and bank balance', async () => {
    const expenses = new InMemoryExpenseRepository()
    const budgets = new InMemoryBudgetRepository()
    const period = FiscalMonth.of(2026, 12)
    await budgets.initialize(OpenBudget.create(period, [Income.create('salary', 'Salary', Money.fromCents(10000))], [], [Account.residual('other')]))
    const register = new RegisterExpense(
      new InMemoryExpenseEntryRepository(budgets, expenses),
      { now: () => new Date('2026-12-20T12:00:00Z') },
      { generate: () => 'tx-1' },
    )
    const dashboard = new GetDashboard(budgets, expenses, new InMemoryBankBufferRepository(), new InMemoryAccountOrderRepository())

    await register.execute(Money.fromCents(1250), 'other', period, 'Lunch')
    const result = await dashboard.execute()

    expect(result?.available.cents).toBe(8750)
    expect(result?.bankBalance.cents).toBe(8750)
    expect(result?.accounts[0].balance.cents).toBe(8750)
  })

  it('registers, updates, searches and deletes an expense', async () => {
    const expenses = new InMemoryExpenseRepository()
    const period = FiscalMonth.of(2026, 12)
    const budgets = new InMemoryBudgetRepository()
    await budgets.initialize(OpenBudget.create(period, [], [], [Account.residual('food')]))
    const register = new RegisterExpense(
      new InMemoryExpenseEntryRepository(budgets, expenses),
      { now: () => new Date('2026-12-20T12:00:00Z') },
      { generate: () => 'tx-1' },
    )
    const entries = new InMemoryExpenseEntryRepository(budgets, expenses)
    const update = new UpdateExpense(entries)
    const search = new SearchExpenses(expenses)
    const deleteExpense = new DeleteExpense(entries)

    const registered = await register.execute(
      Money.fromEuros(42.5),
      'food',
      period,
      'Supermercado',
    )

    await update.execute(registered.id, { description: 'Compra semanal' })
    const found = await search.execute('compra')
    await deleteExpense.execute(registered.id)
    const remaining = await search.listByPeriod(period)

    expect(found).toHaveLength(1)
    expect(found[0].description).toBe('Compra semanal')
    expect(remaining).toHaveLength(0)
  })
})
