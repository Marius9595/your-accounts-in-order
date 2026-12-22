import { describe, expect, it } from 'vitest'
import { FiscalMonth } from '../../shared/domain/FiscalMonth'
import { Money } from '../../shared/domain/Money'
import { Account } from '../domain/Account'
import { FixedObligation } from '../domain/FixedObligation'
import { Income } from '../domain/Income'
import { OpenBudget } from '../domain/OpenBudget'
import { InMemoryBudgetRepository } from '../infrastructure/InMemoryBudgetRepository'
import { InMemoryExpenseRepository } from '../../expenses/infrastructure/InMemoryExpenseRepository'
import { InMemoryMonthClosingRepository } from '../infrastructure/InMemoryMonthClosingRepository'
import { CloseMonth } from './CloseMonth'

describe('CloseMonth', () => {
  it('closes the current month and creates the next one atomically', async () => {
    const period = FiscalMonth.of(2026, 12)
    const budget = OpenBudget.create(
      period,
      [Income.create('salary', 'Salary', Money.fromEuros(2000))],
      [FixedObligation.installment('loan', 'Loan', Money.fromEuros(65), 1)],
      [Account.residual('residual')],
    )
    const budgets = new InMemoryBudgetRepository()
    const expenses = new InMemoryExpenseRepository()
    await budgets.saveOpen(budget)
    const closeMonth = new CloseMonth(new InMemoryMonthClosingRepository(budgets, expenses), { now: () => new Date('2026-12-31T12:00:00Z') })
    const preview = await closeMonth.preview(period)

    const result = await closeMonth.execute(preview)

    expect(result.closed.period.equals(period)).toBe(true)
    expect(result.open.period.equals(period.next())).toBe(true)
    expect(result.report.monthlyLiquidityReleased.cents).toBe(6500)
  })
})
