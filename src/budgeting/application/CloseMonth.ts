import type { Clock } from '../../shared/domain/Clock'
import type { FiscalMonth } from '../../shared/domain/FiscalMonth'
import type { BudgetTransaction } from '../domain/OpenBudget'
import type { BudgetRepository } from '../domain/BudgetRepository'
import type { ExpenseRepository } from '../../expenses/domain/ExpenseRepository'
import type { ClosingReport } from '../domain/ClosingReport'
import type { ClosedBudget } from '../domain/ClosedBudget'

export interface CloseMonthResult {
  closed: ClosedBudget
  open: import('../domain/OpenBudget').OpenBudget
  report: ClosingReport
}

export class CloseMonth {
  constructor(
    private readonly budgets: BudgetRepository,
    private readonly expenses: ExpenseRepository,
    private readonly clock: Clock,
  ) {}

  async execute(period: FiscalMonth): Promise<CloseMonthResult> {
    const budget = await this.budgets.getOpen(period)
    if (!budget) throw new RangeError(`No open budget for ${period.toKey()}`)

    const transactions = await this.expenses.listByPeriod(period)
    const budgetTransactions: BudgetTransaction[] = transactions.map((transaction) => ({
      accountId: transaction.accountId,
      amount: transaction.amount,
    }))
    const closedAt = this.clock.now()
    const { budget: closed, report } = budget.close(budgetTransactions, closedAt)
    const open = budget.openNextMonth(period.next())

    await this.budgets.closeMonth(closed, open)
    return { closed, open, report }
  }
}
