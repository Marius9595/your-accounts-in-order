import type { FiscalMonth } from '../../shared/domain/FiscalMonth'
import type { InMemoryExpenseRepository } from '../../expenses/infrastructure/InMemoryExpenseRepository'
import { ClosingDataChangedError, type MonthClosingPreview, type MonthClosingRepository, type MonthClosingResult } from '../domain/MonthClosingRepository'
import type { InMemoryBudgetRepository } from './InMemoryBudgetRepository'
import { closingRevision } from './monthClosingSnapshot'

export class InMemoryMonthClosingRepository implements MonthClosingRepository {
  constructor(private readonly budgets: InMemoryBudgetRepository, private readonly expenses: InMemoryExpenseRepository) {}

  async preview(period: FiscalMonth): Promise<MonthClosingPreview> {
    const budget = this.budgets.requireClosingBudget(period)
    const transactions = this.expenses.findByPeriod(period)
    return { period, report: budget.closingReport(transactions), pendingPayments: budget.totalPendingPayments(), revision: closingRevision(budget, transactions) }
  }

  async close(period: FiscalMonth, revision: string, closedAt: Date): Promise<MonthClosingResult> {
    const budget = this.budgets.requireClosingBudget(period)
    const transactions = this.expenses.findByPeriod(period)
    if (closingRevision(budget, transactions) !== revision) throw new ClosingDataChangedError()
    const { budget: closed, report } = budget.close(transactions, closedAt)
    const open = budget.openNextMonth(period.next())
    this.budgets.storeClosing(closed, open)
    return { closed, open, report }
  }
}
