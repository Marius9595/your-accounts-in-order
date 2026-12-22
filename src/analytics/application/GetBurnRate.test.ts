import { describe, expect, it } from 'vitest'
import { Account } from '../../budgeting/domain/Account'
import { FixedObligation } from '../../budgeting/domain/FixedObligation'
import { Income } from '../../budgeting/domain/Income'
import { OpenBudget } from '../../budgeting/domain/OpenBudget'
import { InMemoryBudgetRepository } from '../../budgeting/infrastructure/InMemoryBudgetRepository'
import { Transaction } from '../../expenses/domain/Transaction'
import { InMemoryExpenseRepository } from '../../expenses/infrastructure/InMemoryExpenseRepository'
import type { Clock } from '../../shared/domain/Clock'
import { FiscalMonth } from '../../shared/domain/FiscalMonth'
import { Money } from '../../shared/domain/Money'
import { GetBurnRate } from './GetBurnRate'

function budget(period: FiscalMonth, income: number, fixed = 0): OpenBudget {
  return OpenBudget.create(period, [Income.create('income', 'Income', Money.fromCents(income))],
    [FixedObligation.recurring('fixed', 'Fixed', Money.fromCents(fixed))], [Account.residual('other')])
}

function expense(period: FiscalMonth, id: string, day: number, cents: number): Transaction {
  return Transaction.create(id, Money.fromCents(cents), 'other', period,
    new Date(Date.UTC(period.year, period.month - 1, day, 12)), 'Expense')
}

function clock(year: number, month: number, day: number): Clock {
  return { now: () => new Date(year, month - 1, day, 12) }
}

describe('GetBurnRate', () => {
  it('returns no result without an open budget', async () => {
    const burnRate = new GetBurnRate(new InMemoryBudgetRepository(), new InMemoryExpenseRepository(), clock(2027, 3, 15))

    const result = await burnRate.execute(3)

    expect(result).toBeNull()
  })

  it('compares spending through today with historical monthly percentages for each window', async () => {
    const budgets = new InMemoryBudgetRepository()
    const expenses = new InMemoryExpenseRepository()
    const current = FiscalMonth.of(2027, 3)
    await budgets.saveOpen(budget(current, 10000))
    await expenses.save(expense(current, 'today', 15, 5000))
    await expenses.save(expense(current, 'future', 16, 9999))
    const samples = [
      { period: FiscalMonth.of(2027, 2), income: 10000, fixed: 0, spent: 2500 },
      { period: FiscalMonth.of(2027, 1), income: 20000, fixed: 4000, spent: 8000 },
      { period: FiscalMonth.of(2026, 12), income: 10000, fixed: 10000, spent: 1000 },
      { period: FiscalMonth.of(2026, 11), income: 10000, fixed: 0, spent: 10000 },
      { period: FiscalMonth.of(2026, 10), income: 10000, fixed: 0, spent: 0 },
      { period: FiscalMonth.of(2026, 3), income: 10000, fixed: 0, spent: 1000 },
      { period: FiscalMonth.of(2026, 2), income: 10000, fixed: 0, spent: 9000 },
    ]
    for (const sample of samples) {
      const transactions = sample.spent === 0 ? [] : [expense(sample.period, sample.period.toKey(), 14, sample.spent)]
      if (sample.period.equals(FiscalMonth.of(2027, 2))) transactions.push(expense(sample.period, 'historical-later', 16, 5000))
      await budgets.saveClosed(budget(sample.period, sample.income, sample.fixed).close(transactions, new Date('2027-03-01T12:00:00Z')).budget)
      for (const transaction of transactions) await expenses.save(transaction)
    }
    const burnRate = new GetBurnRate(budgets, expenses, clock(2027, 3, 15))

    const last3 = await burnRate.execute(3)
    const last6 = await burnRate.execute(6)
    const last12 = await burnRate.execute(12)

    expect(last3?.status).toBe('ready')
    if (last3?.status !== 'ready' || last6?.status !== 'ready' || last12?.status !== 'ready') throw new Error('Expected burn rates')
    expect(last3.day).toBe(15)
    expect(last3.current.status).toBe('available')
    if (last3.current.status !== 'available') throw new Error('Expected a positive current budget')
    expect(last3.current.spent.cents).toBe(5000)
    expect(last3.current.percentage).toBe(50)
    expect(last3.historical).toEqual({ averagePercentage: 37.5, monthsObserved: 2, monthsExcluded: 1 })
    expect(last6.historical).toEqual({ averagePercentage: 43.75, monthsObserved: 4, monthsExcluded: 1 })
    expect(last12.historical).toEqual({ averagePercentage: 37, monthsObserved: 5, monthsExcluded: 1 })
  })

  it.each([{ year: 2024, lastDay: 29 }, { year: 2025, lastDay: 28 }])(
    'uses the end of February for a comparison on March 31 ($year)',
    async ({ year, lastDay }) => {
      const budgets = new InMemoryBudgetRepository()
      const expenses = new InMemoryExpenseRepository()
      const february = FiscalMonth.of(year, 2)
      const februaryExpense = expense(february, 'february', lastDay, 20000)
      await budgets.saveClosed(budget(february, 10000).close([februaryExpense], new Date(year, 2, 1)).budget)
      await budgets.saveOpen(budget(FiscalMonth.of(year, 3), 10000))
      await expenses.save(februaryExpense)
      const burnRate = new GetBurnRate(budgets, expenses, clock(year, 3, 31))

      const result = await burnRate.execute(3)

      expect(result?.status).toBe('ready')
      if (result?.status !== 'ready') throw new Error('Expected burn rate')
      expect(result.historical).toEqual({ averagePercentage: 200, monthsObserved: 1, monthsExcluded: 0 })
    },
  )

  it('reports an unavailable current percentage and excludes non-positive historical budgets', async () => {
    const budgets = new InMemoryBudgetRepository()
    const expenses = new InMemoryExpenseRepository()
    const current = FiscalMonth.of(2027, 3)
    const february = FiscalMonth.of(2027, 2)
    const january = FiscalMonth.of(2027, 1)
    await budgets.saveOpen(budget(current, 10000, 11000))
    await budgets.saveClosed(budget(february, 0).close([], new Date('2027-03-01T12:00:00Z')).budget)
    await budgets.saveClosed(budget(january, 10000, 11000).close([], new Date('2027-02-01T12:00:00Z')).budget)
    await expenses.save(expense(current, 'current', 10, 500))
    const burnRate = new GetBurnRate(budgets, expenses, clock(2027, 3, 15))

    const result = await burnRate.execute(3)

    expect(result?.status).toBe('ready')
    if (result?.status !== 'ready') throw new Error('Expected burn rate')
    expect(result.current.status).toBe('nonPositiveBudget')
    expect(result.current.spent.cents).toBe(500)
    expect(result.historical).toEqual({ averagePercentage: null, monthsObserved: 0, monthsExcluded: 2 })
  })

  it('keeps spending above 100% and reports an empty history without inventing an average', async () => {
    const budgets = new InMemoryBudgetRepository()
    const expenses = new InMemoryExpenseRepository()
    const period = FiscalMonth.of(2027, 3)
    await budgets.saveOpen(budget(period, 10000))
    await expenses.save(expense(period, 'overspent', 15, 16000))
    const burnRate = new GetBurnRate(budgets, expenses, clock(2027, 3, 15))

    const result = await burnRate.execute(3)

    expect(result?.status).toBe('ready')
    if (result?.status !== 'ready' || result.current.status !== 'available') throw new Error('Expected available burn rate')
    expect(result.current.percentage).toBe(160)
    expect(result.historical).toEqual({ averagePercentage: null, monthsObserved: 0, monthsExcluded: 0 })
  })

  it('reports zero current disposable income as unavailable', async () => {
    const budgets = new InMemoryBudgetRepository()
    await budgets.saveOpen(budget(FiscalMonth.of(2027, 3), 10000, 10000))
    const burnRate = new GetBurnRate(budgets, new InMemoryExpenseRepository(), clock(2027, 3, 15))

    const result = await burnRate.execute(3)

    expect(result?.status).toBe('ready')
    if (result?.status !== 'ready') throw new Error('Expected burn rate')
    expect(result.current.status).toBe('nonPositiveBudget')
  })

  it('reports a month mismatch rather than comparing against the wrong calendar day', async () => {
    const budgets = new InMemoryBudgetRepository()
    await budgets.saveOpen(budget(FiscalMonth.of(2027, 4), 10000))
    const burnRate = new GetBurnRate(budgets, new InMemoryExpenseRepository(), clock(2027, 3, 15))

    const result = await burnRate.execute(3)

    expect(result?.status).toBe('periodMismatch')
    if (result?.status !== 'periodMismatch') throw new Error('Expected a mismatch')
    expect(result.period.toKey()).toBe('2027-04')
    expect(result.calendarPeriod.toKey()).toBe('2027-03')
  })
})
