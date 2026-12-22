import { describe, expect, it } from 'vitest'
import { FiscalMonth } from '../../shared/domain/FiscalMonth'
import { Money } from '../../shared/domain/Money'
import { Account } from '../domain/Account'
import { Income } from '../domain/Income'
import { OpenBudget } from '../domain/OpenBudget'
import { InMemoryBudgetRepository } from '../infrastructure/InMemoryBudgetRepository'
import { ManageIncomes } from './ManageIncomes'

describe('ManageIncomes', () => {
  it('adds, edits and removes income while updating the budget calculations', async () => {
    const budgets = new InMemoryBudgetRepository()
    const period = FiscalMonth.of(2026, 12)
    await budgets.initialize(OpenBudget.create(period, [], [], [Account.residual('other')]))
    const manage = new ManageIncomes(budgets)

    await manage.add(period, 'salary', 'Salary', Money.fromCents(150050))
    const edited = await manage.edit(period, 'salary', 'Salary updated', Money.fromCents(200025))
    const removed = await manage.remove(period, 'salary')

    expect(edited.incomes).toEqual([Income.create('salary', 'Salary updated', Money.fromCents(200025))])
    expect(edited.residualAllocation().cents).toBe(200025)
    expect(edited.expectedBankBalance([]).cents).toBe(200025)
    expect(removed.totalIncome().cents).toBe(0)
    expect((await budgets.getCurrent())?.incomes).toEqual([])
  })

  it('rejects invalid and duplicate income without changing the budget', async () => {
    const budgets = new InMemoryBudgetRepository()
    const period = FiscalMonth.of(2026, 12)
    const existing = Income.create('salary', 'Salary', Money.fromCents(100))
    await budgets.initialize(OpenBudget.create(period, [existing], [], [Account.residual('other')]))
    const manage = new ManageIncomes(budgets)

    expect(() => manage.edit(period, 'salary', ' ', Money.fromCents(10))).toThrow(RangeError)
    expect(() => manage.edit(period, 'salary', 'Salary', Money.fromCents(-1))).toThrow(RangeError)
    await expect(manage.add(period, 'salary', 'Duplicate', Money.zero())).rejects.toThrow(RangeError)
    await expect(manage.remove(period, 'missing')).rejects.toThrow(RangeError)

    expect((await budgets.getCurrent())?.incomes).toEqual([existing])
  })

  it('inherits incomes into the next month without changing the closed snapshot', async () => {
    const budgets = new InMemoryBudgetRepository()
    const period = FiscalMonth.of(2026, 12)
    const budget = OpenBudget.create(period, [Income.create('salary', 'Salary', Money.fromCents(100))], [], [Account.residual('other')])
    const closed = budget.close([], new Date('2026-12-31T12:00:00Z')).budget
    await budgets.saveClosed(closed)
    await budgets.saveOpen(budget.openNextMonth(period.next()))
    const manage = new ManageIncomes(budgets)

    await manage.edit(period.next(), 'salary', 'New salary', Money.fromCents(200))

    expect((await budgets.getClosed(period))?.incomes[0].amount.cents).toBe(100)
    expect((await budgets.getOpen(period.next()))?.incomes[0].amount.cents).toBe(200)
  })
})
