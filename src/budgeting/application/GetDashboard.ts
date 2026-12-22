import type { Money } from '../../shared/domain/Money'
import type { FiscalMonth } from '../../shared/domain/FiscalMonth'
import type { ExpenseRepository } from '../../expenses/domain/ExpenseRepository'
import type { BankBufferRepository } from '../domain/BankBufferRepository'
import type { BudgetRepository } from '../domain/BudgetRepository'

export interface Dashboard {
  period: FiscalMonth
  income: Money
  paid: Money
  pending: Money
  available: Money
  bankBalance: Money
  overAllocated: boolean
  accounts: readonly { id: string; name: string; balance: Money }[]
}

export class GetDashboard {
  constructor(
    private readonly budgets: BudgetRepository,
    private readonly expenses: ExpenseRepository,
    private readonly bankBuffer: BankBufferRepository,
  ) {}

  async execute(): Promise<Dashboard | null> {
    const budget = await this.budgets.getCurrent()
    if (!budget) return null

    const [transactions, buffer] = await Promise.all([
      this.expenses.listByPeriod(budget.period),
      this.bankBuffer.get(),
    ])

    return {
      period: budget.period,
      income: budget.totalIncome(),
      paid: budget.paidObligations(),
      pending: budget.totalPendingPayments(),
      available: budget.availableNow(transactions),
      bankBalance: budget.expectedBankBalance(transactions, buffer),
      overAllocated: budget.isOverAllocated(),
      accounts: budget.accounts
        .filter((account) => account.status === 'ACTIVE')
        .map((account) => ({
          id: account.id,
          name: account.name,
          balance: budget.accountBalance(account.id, transactions),
        })),
    }
  }
}
