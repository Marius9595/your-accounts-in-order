import { describe, expect, it } from 'vitest'
import { Account } from '../../budgeting/domain/Account'
import { FixedObligation } from '../../budgeting/domain/FixedObligation'
import { Income } from '../../budgeting/domain/Income'
import { OpenBudget } from '../../budgeting/domain/OpenBudget'
import { InMemoryBudgetRepository } from '../../budgeting/infrastructure/InMemoryBudgetRepository'
import { Transaction } from '../../expenses/domain/Transaction'
import { FiscalMonth } from '../../shared/domain/FiscalMonth'
import { Money } from '../../shared/domain/Money'
import { GetSavingsEvolution } from './GetSavingsEvolution'

describe('GetSavingsEvolution', () => {
  it('returns no history when there is no open budget', async () => {
    const evolution = new GetSavingsEvolution(new InMemoryBudgetRepository())

    const result = await evolution.execute()

    expect(result).toBeNull()
  })

  it('uses the closed surplus rather than adding the savings allocation again', async () => {
    const budgets = new InMemoryBudgetRepository()
    const accounts = [Account.residual('other'), Account.savings('savings', 'Savings', Money.fromCents(30000))]
    for (let month = 12; month >= 7; month--) {
      const period = FiscalMonth.of(2026, month)
      const budget = OpenBudget.create(period, [Income.create('salary', 'Salary', Money.fromCents(100000))],
        [FixedObligation.recurring('rent', 'Rent', Money.fromCents(10000))], accounts)
      const expenses = [Transaction.create(`expense-${month}`, Money.fromCents(month * 1000), 'savings', period,
        new Date(Date.UTC(2026, month - 1, 15, 12)), 'Expense')]
      await budgets.saveClosed(budget.close(expenses, new Date('2027-01-01T12:00:00Z')).budget)
    }
    await budgets.saveOpen(OpenBudget.create(FiscalMonth.of(2027, 1),
      [Income.create('salary', 'Changed income', Money.fromCents(200000))], [], accounts))
    const evolution = new GetSavingsEvolution(budgets)

    const result = await evolution.execute()

    expect(result?.map((month) => [month.period.toKey(), month.surplus.cents, month.income.cents, month.savingsRate])).toEqual([
      ['2026-07', 83000, 100000, 83],
      ['2026-08', 82000, 100000, 82],
      ['2026-09', 81000, 100000, 81],
      ['2026-10', 80000, 100000, 80],
      ['2026-11', 79000, 100000, 79],
      ['2026-12', 78000, 100000, 78],
    ])
  })

  it('keeps deficits and reports no rate when there is no income', async () => {
    const budgets = new InMemoryBudgetRepository()
    const period = FiscalMonth.of(2026, 12)
    const budget = OpenBudget.create(period, [], [], [Account.residual('other')])
    const expense = Transaction.create('expense', Money.fromCents(500), 'other', period,
      new Date('2026-12-10T12:00:00Z'), 'Expense')
    await budgets.saveClosed(budget.close([expense], new Date('2026-12-31T12:00:00Z')).budget)
    const previous = period.previous()
    const previousBudget = OpenBudget.create(previous, [Income.create('income', 'Income', Money.fromCents(1000))], [], [Account.residual('other')])
    const previousExpense = Transaction.create('previous', Money.fromCents(1500), 'other', previous,
      new Date('2026-11-10T12:00:00Z'), 'Expense')
    await budgets.saveClosed(previousBudget.close([previousExpense], new Date('2026-11-30T12:00:00Z')).budget)
    await budgets.saveOpen(OpenBudget.create(period.next(), [], [], [Account.residual('other')]))
    const evolution = new GetSavingsEvolution(budgets)

    const result = await evolution.execute()

    expect(result?.map((month) => [month.surplus.cents, month.savingsRate])).toEqual([[-500, -50], [-500, null]])
  })
})
