import { describe, expect, it } from 'vitest'
import { Account } from '../../budgeting/domain/Account'
import { Income } from '../../budgeting/domain/Income'
import { OpenBudget } from '../../budgeting/domain/OpenBudget'
import { InMemoryBudgetRepository } from '../../budgeting/infrastructure/InMemoryBudgetRepository'
import { Transaction } from '../../expenses/domain/Transaction'
import { InMemoryExpenseRepository } from '../../expenses/infrastructure/InMemoryExpenseRepository'
import { FiscalMonth } from '../../shared/domain/FiscalMonth'
import { Money } from '../../shared/domain/Money'
import { GetAccountCalibration } from './GetAccountCalibration'

function budget(period: FiscalMonth, accounts: Account[]): OpenBudget {
  return OpenBudget.create(period, [Income.create('salary', 'Salary', Money.fromCents(100000))], [], [
    Account.residual('other', 'Other'),
    ...accounts,
  ])
}

function expense(period: FiscalMonth, id: string, accountId: string, cents: number): Transaction {
  return Transaction.create(id, Money.fromCents(cents), accountId, period,
    new Date(Date.UTC(period.year, period.month - 1, 15, 12)), 'Expense')
}

describe('GetAccountCalibration', () => {
  it('returns no calibration if there is no open budget', async () => {
    const calibration = new GetAccountCalibration(new InMemoryBudgetRepository(), new InMemoryExpenseRepository())

    const result = await calibration.execute(3)

    expect(result).toBeNull()
  })

  it('keeps the current allocation and reports no average when there is no history', async () => {
    const budgets = new InMemoryBudgetRepository()
    await budgets.saveOpen(budget(FiscalMonth.of(2027, 1), [Account.capped('food', 'Food', Money.fromCents(100500))]))
    const calibration = new GetAccountCalibration(budgets, new InMemoryExpenseRepository())

    const result = await calibration.execute(3)

    expect(result?.accounts.map((account) => [account.id, account.allocated.cents, account.averageSpent, account.monthsObserved])).toEqual([
      ['other', -500, null, 0], ['food', 100500, null, 0],
    ])
  })

  it('compares current allocations with actual spending in the last 3, 6 and 12 calendar months', async () => {
    const budgets = new InMemoryBudgetRepository()
    const expenses = new InMemoryExpenseRepository()
    const food = Account.capped('food', 'Old name', Money.fromCents(5000))
    for (let month = 1; month <= 12; month++) {
      const period = FiscalMonth.of(2026, month)
      const transactions = month === 11 ? [] : month === 12
        ? [expense(period, 'food-december-1', 'food', 500), expense(period, 'food-december-2', 'food', 700)]
        : [expense(period, `food-${month}`, 'food', month * 100)]
      await budgets.saveClosed(budget(period, [food]).close(transactions, new Date('2027-01-01T12:00:00Z')).budget)
      for (const transaction of transactions) await expenses.save(transaction)
    }
    const older = FiscalMonth.of(2025, 12)
    const oldExpense = expense(older, 'older', 'food', 90000)
    await budgets.saveClosed(budget(older, [food]).close([oldExpense], new Date('2026-01-01T12:00:00Z')).budget)
    await expenses.save(oldExpense)
    const currentPeriod = FiscalMonth.of(2027, 1)
    await budgets.saveOpen(budget(currentPeriod, [food.rename('Food').withLimit(Money.fromCents(40000))]))
    await expenses.save(expense(currentPeriod, 'current', 'food', 50000))
    const calibration = new GetAccountCalibration(budgets, expenses)

    const last3 = await calibration.execute(3)
    const last6 = await calibration.execute(6)
    const last12 = await calibration.execute(12)

    expect(last3?.period.equals(currentPeriod)).toBe(true)
    expect(last3?.accounts.map((account) => [account.id, account.name, account.allocated.cents, account.averageSpent?.cents, account.monthsObserved])).toEqual([
      ['other', 'Other', 60000, 0, 3],
      ['food', 'Food', 40000, 733, 3],
    ])
    expect(last6?.accounts[1].averageSpent?.cents).toBe(767)
    expect(last6?.accounts[1].monthsObserved).toBe(6)
    expect(last12?.accounts[1].averageSpent?.cents).toBe(558)
    expect(last12?.accounts[1].monthsObserved).toBe(12)
  })

  it('excludes missing and archived accounts, counts active months without expenses and reports missing history', async () => {
    const budgets = new InMemoryBudgetRepository()
    const expenses = new InMemoryExpenseRepository()
    const food = Account.capped('food', 'Food', Money.fromCents(5000))
    const december = FiscalMonth.of(2026, 12)
    const november = FiscalMonth.of(2026, 11)
    const october = FiscalMonth.of(2026, 10)
    const september = FiscalMonth.of(2026, 9)
    const archivedExpense = expense(november, 'archived-expense', 'food', 9999)
    const foodExpense = expense(october, 'food-expense', 'food', 101)
    await budgets.saveClosed(budget(december, []).close([], new Date('2027-01-01T12:00:00Z')).budget)
    await budgets.saveClosed(budget(november, [food.archive()]).close([archivedExpense], new Date('2027-01-01T12:00:00Z')).budget)
    await budgets.saveClosed(budget(october, [food]).close([foodExpense], new Date('2027-01-01T12:00:00Z')).budget)
    await budgets.saveClosed(budget(september, [food]).close([], new Date('2027-01-01T12:00:00Z')).budget)
    await expenses.save(archivedExpense)
    await expenses.save(foodExpense)
    await budgets.saveOpen(budget(FiscalMonth.of(2027, 1), [
      food, Account.capped('new', 'New', Money.fromCents(1000)), Account.capped('old', 'Old', Money.zero()).archive(),
    ]))
    const calibration = new GetAccountCalibration(budgets, expenses)

    const result = await calibration.execute(6)
    const last3 = await calibration.execute(3)

    expect(result?.accounts.map((account) => [account.id, account.averageSpent?.cents ?? null, account.monthsObserved])).toEqual([
      ['other', 0, 4], ['food', 51, 2], ['new', null, 0],
    ])
    expect(last3?.accounts.find((account) => account.id === 'food')?.averageSpent?.cents).toBe(101)
    expect(last3?.accounts.find((account) => account.id === 'food')?.monthsObserved).toBe(1)
  })
})
