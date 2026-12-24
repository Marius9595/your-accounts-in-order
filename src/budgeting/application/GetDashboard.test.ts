import { describe, expect, it } from 'vitest'
import { FiscalMonth } from '../../shared/domain/FiscalMonth'
import { Money } from '../../shared/domain/Money'
import { Transaction } from '../../expenses/domain/Transaction'
import { InMemoryExpenseRepository } from '../../expenses/infrastructure/InMemoryExpenseRepository'
import { Account } from '../domain/Account'
import { AccountOrder } from '../domain/AccountOrder'
import { FixedObligation } from '../domain/FixedObligation'
import { Income } from '../domain/Income'
import { OpenBudget } from '../domain/OpenBudget'
import { InMemoryAccountOrderRepository } from '../infrastructure/InMemoryAccountOrderRepository'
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
      new InMemoryAccountOrderRepository(),
    )

    const result = await dashboard.execute()

    expect(result).toBeNull()
  })

  it('summarizes the open month using its expenses and bank buffer', async () => {
    const period = FiscalMonth.of(2026, 12)
    const budget = OpenBudget.create(
      period,
      [Income.create('salary', 'Salary', Money.fromCents(212345))],
      [
        FixedObligation.recurring('paid', 'Rent', Money.fromCents(100000), 'PAID'),
        FixedObligation.recurring('pending', 'Bills', Money.fromCents(31265)),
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
    await expenses.save(Transaction.create('food-expense', Money.fromCents(11327), 'food', period, new Date('2026-12-10T12:00:00Z'), 'Food'))
    await expenses.save(Transaction.create('other-expense', Money.fromCents(49931), 'other', period, new Date('2026-12-11T12:00:00Z'), 'Other'))
    await expenses.save(Transaction.create('older', Money.fromCents(10000), 'food', period.previous(), new Date('2026-11-10T12:00:00Z'), 'Old'))
    const dashboard = new GetDashboard(budgets, expenses, bankBuffer, new InMemoryAccountOrderRepository())

    const result = await dashboard.execute()

    expect(result?.available.cents).toBe(19822)
    expect(result?.bankBalance?.cents).toBe(56087)
    expect(result?.paid.cents).toBe(100000)
    expect(result?.pending.cents).toBe(31265)
    expect(result?.accounts.map((account) => [account.id, account.balance.cents])).toEqual([
      ['other', 1149],
      ['food', 18673],
    ])
    expect(result?.accounts[1].allocated.cents).toBe(30000)
    expect(result?.accounts[1].spent.cents).toBe(11327)
    expect(result?.accounts[1].progress).toBeCloseTo(37.756667)
  })

  it('reports how much of the initial available amount has been used and which account is residual', async () => {
    const period = FiscalMonth.of(2026, 12)
    const budgets = new InMemoryBudgetRepository()
    const expenses = new InMemoryExpenseRepository()
    await budgets.saveOpen(OpenBudget.create(period, [Income.create('salary', 'Salary', Money.fromCents(100000))],
      [FixedObligation.recurring('rent', 'Rent', Money.fromCents(20000))],
      [Account.residual('other'), Account.capped('food', 'Food', Money.fromCents(30000))]))
    await expenses.save(Transaction.create('food', Money.fromCents(20000), 'food', period, new Date('2026-12-10T12:00:00Z'), 'Food'))
    const dashboard = new GetDashboard(budgets, expenses, new InMemoryBankBufferRepository(), new InMemoryAccountOrderRepository())

    const result = await dashboard.execute()

    expect(result?.initialAvailable.cents).toBe(80000)
    expect(result?.usedProgress).toBe(25)
    expect(result?.accounts.map((account) => [account.id, account.isResidual])).toEqual([['other', true], ['food', false]])
  })

  it('lists the accounts in the order chosen by the user', async () => {
    const period = FiscalMonth.of(2026, 12)
    const budgets = new InMemoryBudgetRepository()
    await budgets.saveOpen(OpenBudget.create(period, [], [], [Account.residual('other'), Account.capped('food', 'Food', Money.zero())]))
    const orders = new InMemoryAccountOrderRepository()
    await orders.save(AccountOrder.of(['food']))
    const dashboard = new GetDashboard(budgets, new InMemoryExpenseRepository(), new InMemoryBankBufferRepository(), orders)

    const result = await dashboard.execute()

    expect(result?.accounts.map((account) => account.id)).toEqual(['food', 'other'])
  })

  it('omits the used share when there is no positive initial available amount', async () => {
    const period = FiscalMonth.of(2026, 12)
    const budgets = new InMemoryBudgetRepository()
    await budgets.saveOpen(OpenBudget.create(period, [], [], [Account.residual('other')]))
    const dashboard = new GetDashboard(budgets, new InMemoryExpenseRepository(), new InMemoryBankBufferRepository(), new InMemoryAccountOrderRepository())

    const result = await dashboard.execute()

    expect(result?.usedProgress).toBeNull()
  })

  it('reflects a changed bank buffer without changing the available budget', async () => {
    const period = FiscalMonth.of(2026, 12)
    const budgets = new InMemoryBudgetRepository()
    const expenses = new InMemoryExpenseRepository()
    const repository = new InMemoryBankBufferRepository()
    await budgets.initialize(OpenBudget.create(period, [Income.create('salary', 'Salary', Money.fromCents(100000))], [], [Account.residual('other')]))
    const dashboard = new GetDashboard(budgets, expenses, repository, new InMemoryAccountOrderRepository())
    const buffer = new ManageBankBuffer(repository)

    await buffer.change('200,50')
    const result = await dashboard.execute()

    expect(result?.available.cents).toBe(100000)
    expect(result?.bankBalance?.cents).toBe(120050)
  })

  it('shows closed snapshots without applying later account, income or bank buffer changes', async () => {
    const period = FiscalMonth.of(2026, 12)
    const account = Account.capped('food', 'Old name', Money.fromCents(30000))
    const archived = Account.capped('old', 'Archived', Money.fromCents(1000), 'ARCHIVED')
    const budget = OpenBudget.create(period, [Income.create('salary', 'Salary', Money.fromCents(100000))],
      [FixedObligation.recurring('rent', 'Rent', Money.fromCents(20000), 'PAID'),
        FixedObligation.recurring('bill', 'Bill', Money.fromCents(5000))],
      [Account.residual('other'), account, archived])
    const expenses = new InMemoryExpenseRepository()
    const budgets = new InMemoryBudgetRepository()
    const bankBuffer = new InMemoryBankBufferRepository()
    const transaction = Transaction.create('expense', Money.fromCents(5000), 'food', period, new Date('2026-12-10T12:00:00Z'), 'Food')
    await expenses.save(transaction)
    await budgets.saveClosed(budget.close([transaction], new Date('2026-12-31T12:00:00Z')).budget)
    await budgets.saveOpen(OpenBudget.create(period.next(), [Income.create('salary', 'Salary', Money.fromCents(200000))],
      [], [Account.residual('other'), account.rename('New name').withLimit(Money.fromCents(50000))]))
    await bankBuffer.save(Money.fromCents(90000))
    const dashboard = new GetDashboard(budgets, expenses, bankBuffer, new InMemoryAccountOrderRepository())

    const historical = await dashboard.execute(period)
    const current = await dashboard.execute()

    expect(historical?.isHistorical).toBe(true)
    expect(historical?.available.cents).toBe(70000)
    expect(historical?.income.cents).toBe(100000)
    expect(historical?.paid.cents).toBe(20000)
    expect(historical?.pending.cents).toBe(5000)
    expect(historical?.bankBalance).toBeNull()
    expect(historical?.accounts.map((item) => [item.name, item.balance.cents, item.isArchived])).toEqual([
      ['Varios o imprevistos', 45000, false], ['Old name', 25000, false], ['Archived', 1000, true],
    ])
    expect(historical?.accounts[1].allocated.cents).toBe(30000)
    expect(historical?.accounts[1].spent.cents).toBe(5000)
    expect(historical?.accounts[1].progress).toBeCloseTo(100 / 6)
    expect(historical?.accounts[2].progress).toBe(0)
    expect(current?.isHistorical).toBe(false)
    expect(current?.income.cents).toBe(200000)
    expect(current?.bankBalance?.cents).toBe(290000)
    expect(current?.accounts.map((item) => item.name)).toEqual(['Varios o imprevistos', 'New name'])
    expect(current?.periods.map((item) => item.toKey())).toEqual(['2027-01', '2026-12'])
  })

  it('limits progress to the bar range and omits it for zero or negative allocations', async () => {
    const period = FiscalMonth.of(2026, 12)
    const budget = OpenBudget.create(period, [Income.create('salary', 'Salary', Money.fromCents(10000))], [], [
      Account.residual('other'),
      Account.capped('food', 'Food', Money.fromCents(4000)),
      Account.capped('fuel', 'Fuel', Money.fromCents(7000)),
      Account.capped('empty', 'Empty', Money.zero()),
    ])
    const budgets = new InMemoryBudgetRepository()
    const expenses = new InMemoryExpenseRepository()
    await budgets.saveOpen(budget)
    const date = new Date('2026-12-10T12:00:00Z')
    await expenses.save(Transaction.create('food', Money.fromCents(5000), 'food', period, date, 'Food'))
    await expenses.save(Transaction.create('fuel', Money.fromCents(1750), 'fuel', period, date, 'Fuel'))
    await expenses.save(Transaction.create('empty', Money.fromCents(100), 'empty', period, date, 'Other'))
    const dashboard = new GetDashboard(budgets, expenses, new InMemoryBankBufferRepository(), new InMemoryAccountOrderRepository())

    const result = await dashboard.execute()

    expect(result?.accounts.map((account) => [
      account.id, account.allocated.cents, account.spent.cents, account.balance.cents, account.progress,
    ])).toEqual([
      ['other', -1000, 0, -1000, null],
      ['food', 4000, 5000, -1000, 100],
      ['fuel', 7000, 1750, 5250, 25],
      ['empty', 0, 100, -100, null],
    ])
  })

  it('reports an unavailable selected month rather than showing another month', async () => {
    const period = FiscalMonth.of(2026, 12)
    const budgets = new InMemoryBudgetRepository()
    await budgets.saveOpen(OpenBudget.create(period, [], [], [Account.residual('other')]))
    const dashboard = new GetDashboard(budgets, new InMemoryExpenseRepository(), new InMemoryBankBufferRepository(), new InMemoryAccountOrderRepository())

    const result = dashboard.execute(period.previous())

    await expect(result).rejects.toThrow(RangeError)
  })
})
