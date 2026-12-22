import { describe, expect, it } from 'vitest'
import { FiscalMonth } from '../../shared/domain/FiscalMonth'
import { Money } from '../../shared/domain/Money'
import { Transaction } from '../../expenses/domain/Transaction'
import { InMemoryExpenseRepository } from '../../expenses/infrastructure/InMemoryExpenseRepository'
import { Account } from '../domain/Account'
import { FixedObligation } from '../domain/FixedObligation'
import { Income } from '../domain/Income'
import { OpenBudget } from '../domain/OpenBudget'
import { InMemoryBankBufferRepository } from '../infrastructure/InMemoryBankBufferRepository'
import { InMemoryBudgetRepository } from '../infrastructure/InMemoryBudgetRepository'
import { GetDashboard } from './GetDashboard'
import { ManageBankBuffer } from './ManageBankBuffer'

describe('GetDashboard', () => {
  it('returns no dashboard when there is no open budget', async () => {
    const dashboard = new GetDashboard(
      new InMemoryBudgetRepository(),
      new InMemoryExpenseRepository(),
      new InMemoryBankBufferRepository(),
    )

    const result = await dashboard.execute()

    expect(result).toBeNull()
  })

  it('summarizes the open month using its expenses and bank buffer', async () => {
    const period = FiscalMonth.of(2026, 12)
    const budget = OpenBudget.create(
      period,
      [Income.create('salary', 'Salary', Money.fromCents(196695))],
      [
        FixedObligation.recurring('paid', 'Rent', Money.fromCents(100000), 'PAID'),
        FixedObligation.recurring('pending', 'Bills', Money.fromCents(24246)),
      ],
      [
        Account.residual('other', 'Other'),
        Account.capped('food', 'Food', Money.fromCents(30000)),
        Account.capped('old', 'Old', Money.fromCents(1000), 'ARCHIVED'),
      ],
    )
    const budgets = new InMemoryBudgetRepository()
    const expenses = new InMemoryExpenseRepository()
    const bankBuffer = new InMemoryBankBufferRepository()
    await budgets.saveOpen(budget)
    await bankBuffer.save(Money.fromCents(5000))
    await expenses.save(Transaction.create('food-expense', Money.fromCents(10486), 'food', period, new Date('2026-12-10T12:00:00Z'), 'Food'))
    await expenses.save(Transaction.create('other-expense', Money.fromCents(42400), 'other', period, new Date('2026-12-11T12:00:00Z'), 'Other'))
    await expenses.save(Transaction.create('older', Money.fromCents(10000), 'food', period.previous(), new Date('2026-11-10T12:00:00Z'), 'Old'))
    const dashboard = new GetDashboard(budgets, expenses, bankBuffer)

    const result = await dashboard.execute()

    expect(result?.available.cents).toBe(19563)
    expect(result?.bankBalance.cents).toBe(48809)
    expect(result?.paid.cents).toBe(100000)
    expect(result?.pending.cents).toBe(24246)
    expect(result?.accounts.map((account) => [account.id, account.balance.cents])).toEqual([
      ['other', 49],
      ['food', 19514],
    ])
  })

  it('reflects a changed bank buffer without changing the available budget', async () => {
    const period = FiscalMonth.of(2026, 12)
    const budgets = new InMemoryBudgetRepository()
    const expenses = new InMemoryExpenseRepository()
    const repository = new InMemoryBankBufferRepository()
    await budgets.initialize(OpenBudget.create(period, [Income.create('salary', 'Salary', Money.fromCents(100000))], [], [Account.residual('other')]))
    const dashboard = new GetDashboard(budgets, expenses, repository)
    const buffer = new ManageBankBuffer(repository)

    await buffer.change('200,50')
    const result = await dashboard.execute()

    expect(result?.available.cents).toBe(100000)
    expect(result?.bankBalance.cents).toBe(120050)
  })
})
