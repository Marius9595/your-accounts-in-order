import type { Money } from '../../shared/domain/Money'
import type { FiscalMonth } from '../../shared/domain/FiscalMonth'
import type { ExpenseRepository } from '../../expenses/domain/ExpenseRepository'
import type { BankBufferRepository } from '../domain/BankBufferRepository'
import type { AccountOrderRepository } from '../domain/AccountOrderRepository'
import type { BudgetRepository } from '../domain/BudgetRepository'
import { OpenBudget } from '../domain/OpenBudget'
import { ClosedBudget } from '../domain/ClosedBudget'

export interface Dashboard {
  period: FiscalMonth
  periods: readonly FiscalMonth[]
  isHistorical: boolean
  income: Money
  paid: Money
  pending: Money
  available: Money
  initialAvailable: Money
  usedProgress: number | null
  bankBalance: Money | null
  overAllocated: boolean
  accounts: readonly { id: string; name: string; allocated: Money; spent: Money; balance: Money; progress: number | null; isArchived: boolean; isResidual: boolean }[]
}

function progressOf(spent: Money, allocated: Money): number | null {
  return allocated.cents > 0 ? Math.min(100, Math.max(0, spent.cents / allocated.cents * 100)) : null
}

export class GetDashboard {
  constructor(
    private readonly budgets: BudgetRepository,
    private readonly expenses: ExpenseRepository,
    private readonly bankBuffer: BankBufferRepository,
    private readonly orders: AccountOrderRepository,
  ) {}

  async execute(selectedPeriod?: FiscalMonth): Promise<Dashboard | null> {
    const [current, closed] = await Promise.all([this.budgets.getCurrent(), this.budgets.listClosed()])
    if (!current) {
      if (closed.length > 0) throw new Error('Closed budgets exist without an open budget')
      return null
    }
    if (closed.some((budget) => budget.period.compareTo(current.period) >= 0)) throw new Error('Inconsistent budget periods')
    const budget = !selectedPeriod || current.period.equals(selectedPeriod)
      ? current
      : closed.find((item) => item.period.equals(selectedPeriod))
    if (!budget) throw new RangeError('Selected budget month is unavailable')

    const isHistorical = budget instanceof ClosedBudget
    const snapshot = isHistorical
      ? OpenBudget.create(budget.period, budget.incomes, budget.obligations, budget.accounts)
      : budget
    const [transactions, buffer, order] = await Promise.all([
      this.expenses.listByPeriod(snapshot.period),
      isHistorical ? Promise.resolve(null) : this.bankBuffer.get(),
      this.orders.get(),
    ])

    return {
      period: snapshot.period,
      periods: [current.period, ...closed.map((item) => item.period)].sort((a, b) => b.compareTo(a)),
      isHistorical,
      income: snapshot.totalIncome(),
      paid: snapshot.paidObligations(),
      pending: snapshot.totalPendingPayments(),
      available: isHistorical ? budget.surplus : snapshot.availableNow(transactions),
      initialAvailable: snapshot.disposableIncome(),
      usedProgress: progressOf(snapshot.totalVariableExpenses(transactions), snapshot.disposableIncome()),
      bankBalance: buffer === null ? null : snapshot.expectedBankBalance(transactions, buffer),
      overAllocated: snapshot.isOverAllocated(),
      accounts: order.arrange(snapshot.accounts, (account) => account.id)
        .filter((account) => isHistorical || account.status === 'ACTIVE')
        .map((account) => {
          const breakdown = snapshot.accountBreakdown(account.id, transactions)
          return {
            id: account.id,
            name: account.name,
            ...breakdown,
            progress: progressOf(breakdown.spent, breakdown.allocated),
            isArchived: account.status === 'ARCHIVED',
            isResidual: account.allocation.kind !== 'CAPPED',
          }
        }),
    }
  }
}
