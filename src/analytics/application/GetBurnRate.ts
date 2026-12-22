import type { BudgetRepository } from '../../budgeting/domain/BudgetRepository'
import { OpenBudget } from '../../budgeting/domain/OpenBudget'
import type { ExpenseRepository } from '../../expenses/domain/ExpenseRepository'
import type { Transaction } from '../../expenses/domain/Transaction'
import type { Clock } from '../../shared/domain/Clock'
import { FiscalMonth } from '../../shared/domain/FiscalMonth'
import { BurnRateCalculator, type CurrentBurnRate, type HistoricalBurnRate } from '../domain/BurnRateCalculator'
import { selectHistoricalMonths, type HistoryWindow } from '../domain/HistoricalMonths'

export type BurnRate =
  | { status: 'periodMismatch'; period: FiscalMonth; calendarPeriod: FiscalMonth; window: HistoryWindow }
  | {
      status: 'ready'
      period: FiscalMonth
      day: number
      window: HistoryWindow
      current: CurrentBurnRate
      historical: HistoricalBurnRate
    }

function spendingDays(transactions: readonly Transaction[]) {
  return transactions.map((transaction) => ({ day: transaction.bookedAt.getUTCDate(), amount: transaction.amount }))
}

export class GetBurnRate {
  constructor(
    private readonly budgets: BudgetRepository,
    private readonly expenses: ExpenseRepository,
    private readonly clock: Clock,
  ) {}

  async execute(window: HistoryWindow): Promise<BurnRate | null> {
    const [current, closed] = await Promise.all([this.budgets.getCurrent(), this.budgets.listClosed()])
    if (!current) {
      if (closed.length > 0) throw new Error('Closed budgets exist without an open budget')
      return null
    }
    const selected = selectHistoricalMonths(current.period, closed, window)
    const now = this.clock.now()
    if (!Number.isFinite(now.getTime())) throw new RangeError('Invalid current date')
    const calendarPeriod = FiscalMonth.of(now.getFullYear(), now.getMonth() + 1)
    if (!calendarPeriod.equals(current.period)) {
      return { status: 'periodMismatch', period: current.period, calendarPeriod, window }
    }

    const [currentExpenses, ...history] = await Promise.all([
      this.expenses.listByPeriod(current.period),
      ...selected.map(async (budget) => ({
        initialBudget: OpenBudget.create(budget.period, budget.incomes, budget.obligations, budget.accounts).disposableIncome(),
        expenses: spendingDays(await this.expenses.listByPeriod(budget.period)),
      })),
    ])
    const day = now.getDate()
    const result = BurnRateCalculator.calculate(day, {
      initialBudget: current.disposableIncome(),
      expenses: spendingDays(currentExpenses),
    }, history)
    return { status: 'ready', period: current.period, day, window, ...result }
  }
}
