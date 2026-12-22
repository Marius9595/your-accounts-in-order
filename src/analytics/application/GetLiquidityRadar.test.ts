import { describe, expect, it } from 'vitest'
import { Account } from '../../budgeting/domain/Account'
import { FixedObligation } from '../../budgeting/domain/FixedObligation'
import { Income } from '../../budgeting/domain/Income'
import { OpenBudget } from '../../budgeting/domain/OpenBudget'
import { InMemoryBudgetRepository } from '../../budgeting/infrastructure/InMemoryBudgetRepository'
import { FiscalMonth } from '../../shared/domain/FiscalMonth'
import { Money } from '../../shared/domain/Money'
import { GetLiquidityRadar } from './GetLiquidityRadar'

describe('GetLiquidityRadar', () => {
  it('returns no projection without an open budget', async () => {
    const radar = new GetLiquidityRadar(new InMemoryBudgetRepository())

    const result = await radar.execute()

    expect(result).toBeNull()
  })

  it('groups installment completions by the first month with more disposable income', async () => {
    const period = FiscalMonth.of(2026, 12)
    const budgets = new InMemoryBudgetRepository()
    await budgets.saveOpen(OpenBudget.create(period, [Income.create('salary', 'Salary', Money.fromCents(100000))], [
      FixedObligation.installment('late', 'Later', Money.fromCents(1000), 26),
      FixedObligation.recurring('rent', 'Rent', Money.fromCents(20000), 'PAID'),
      FixedObligation.installment('loan', 'Loan', Money.fromCents(3000), 14),
      FixedObligation.installment('first', 'First', Money.fromCents(10000), 1, 'PAID'),
      FixedObligation.installment('second', 'Second', Money.fromCents(2000), 2),
      FixedObligation.installment('another', 'Another', Money.fromCents(5000), 1),
    ], [Account.residual('other')]))
    const radar = new GetLiquidityRadar(budgets)

    const result = await radar.execute()
    const budgetAfter = await budgets.getCurrent()

    expect(result?.period.equals(period)).toBe(true)
    expect(result?.currentDisposable.cents).toBe(59000)
    expect(result?.events.map((event) => [
      event.period.toKey(), event.released.cents, event.accumulated.cents,
      event.projectedDisposable.cents, event.obligations.map((obligation) => obligation.name),
    ])).toEqual([
      ['2027-01', 15000, 15000, 74000, ['First', 'Another']],
      ['2027-02', 2000, 17000, 76000, ['Second']],
      ['2028-02', 3000, 20000, 79000, ['Loan']],
      ['2029-02', 1000, 21000, 80000, ['Later']],
    ])
    expect(budgetAfter?.period.equals(period)).toBe(true)
    expect(budgetAfter?.obligations.map((obligation) => [obligation.id, obligation.isPaid, obligation.schedule])).toEqual([
      ['late', false, { kind: 'INSTALLMENT', remainingPayments: 26 }],
      ['rent', true, { kind: 'RECURRING' }],
      ['loan', false, { kind: 'INSTALLMENT', remainingPayments: 14 }],
      ['first', true, { kind: 'INSTALLMENT', remainingPayments: 1 }],
      ['second', false, { kind: 'INSTALLMENT', remainingPayments: 2 }],
      ['another', false, { kind: 'INSTALLMENT', remainingPayments: 1 }],
    ])
  })

  it('returns an empty timeline if all obligations are recurring', async () => {
    const budgets = new InMemoryBudgetRepository()
    await budgets.saveOpen(OpenBudget.create(FiscalMonth.of(2026, 12), [], [
      FixedObligation.recurring('rent', 'Rent', Money.fromCents(100)),
    ], [Account.residual('other')]))
    const radar = new GetLiquidityRadar(budgets)

    const result = await radar.execute()

    expect(result?.currentDisposable.cents).toBe(-100)
    expect(result?.events).toEqual([])
  })

  it('matches the disposable income produced by successive monthly rollovers', async () => {
    const budgets = new InMemoryBudgetRepository()
    let budget = OpenBudget.create(FiscalMonth.of(2026, 6), [Income.create('salary', 'Salary', Money.fromCents(10000))], [
      FixedObligation.installment('half-year', 'Half year', Money.fromCents(900), 6, 'PAID'),
      FixedObligation.installment('one-year', 'One year', Money.fromCents(2100), 12),
      FixedObligation.recurring('rent', 'Rent', Money.fromCents(4000)),
    ], [Account.residual('other')])
    await budgets.saveOpen(budget)
    const radar = new GetLiquidityRadar(budgets)

    const projection = await radar.execute()
    const actual: [string, number][] = []
    for (let month = 1; month <= 12; month++) {
      budget = budget.openNextMonth(budget.period.next())
      if (month === 6 || month === 12) actual.push([budget.period.toKey(), budget.disposableIncome().cents])
    }

    expect(projection?.events.map((event) => [event.period.toKey(), event.projectedDisposable.cents])).toEqual(actual)
  })

  it('projects a very long installment without iterating through each month', async () => {
    const budgets = new InMemoryBudgetRepository()
    await budgets.saveOpen(OpenBudget.create(FiscalMonth.of(2026, 12), [], [
      FixedObligation.installment('long', 'Long', Money.fromCents(1), 1000000000),
    ], [Account.residual('other')]))
    const radar = new GetLiquidityRadar(budgets)

    const result = await radar.execute()

    expect(result?.events[0].period.year).toBe(83335360)
    expect(result?.events[0].period.month).toBe(4)
    expect(result?.events[0].projectedDisposable.cents).toBe(0)
  })
})
