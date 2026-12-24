import type { Money } from '../../shared/domain/Money'
import type { ExpenseRepository } from '../../expenses/domain/ExpenseRepository'
import type { Account } from '../domain/Account'
import type { AccountOrderRepository } from '../domain/AccountOrderRepository'
import type { AccountRepository } from '../domain/AccountRepository'
import type { BudgetRepository } from '../domain/BudgetRepository'
import type { BudgetTransaction, OpenBudget } from '../domain/OpenBudget'

export interface AccountFigures {
  allocated: Money
  spent: Money
  balance: Money
  progress: number | null
}

export interface AccountCatalogRow {
  account: Account
  figures: AccountFigures | null
}

export interface DistributionPreview {
  initialAvailable: Money
  assigned: Money
  residual: Money
  overAllocated: boolean
  assignedShare: number
  rows: readonly AccountCatalogRow[]
}

export interface AccountsCatalog {
  initialAvailable: Money
  rows: readonly AccountCatalogRow[]
  preview(limits: ReadonlyMap<string, Money>): DistributionPreview
}

function progressOf(spent: Money, allocated: Money): number | null {
  return allocated.cents > 0 ? Math.min(100, Math.max(0, spent.cents / allocated.cents * 100)) : null
}

function rowsOf(budget: OpenBudget, catalog: readonly Account[], transactions: readonly BudgetTransaction[]): AccountCatalogRow[] {
  return catalog.map((account) => {
    if (account.status !== 'ACTIVE' || !budget.accounts.some((item) => item.id === account.id)) return { account, figures: null }
    const breakdown = budget.accountBreakdown(account.id, transactions)
    return { account, figures: { ...breakdown, progress: progressOf(breakdown.spent, breakdown.allocated) } }
  })
}

function distributionOf(budget: OpenBudget, catalog: readonly Account[], transactions: readonly BudgetTransaction[]): DistributionPreview {
  const initialAvailable = budget.disposableIncome()
  const residual = budget.residualAllocation()
  const assigned = initialAvailable.subtract(residual)
  const assignedShare = initialAvailable.cents > 0 ? Math.min(100, Math.max(0, assigned.cents / initialAvailable.cents * 100)) : 0
  return { initialAvailable, assigned, residual, overAllocated: residual.isNegative(), assignedShare, rows: rowsOf(budget, catalog, transactions) }
}

export class GetAccountsCatalog {
  constructor(
    private readonly budgets: BudgetRepository,
    private readonly accounts: AccountRepository,
    private readonly expenses: ExpenseRepository,
    private readonly orders: AccountOrderRepository,
  ) {}

  async execute(): Promise<AccountsCatalog | null> {
    const budget = await this.budgets.getCurrent()
    if (!budget) return null
    const [accounts, transactions, order] = await Promise.all([
      this.accounts.list(),
      this.expenses.listByPeriod(budget.period),
      this.orders.get(),
    ])
    const arranged = order.arrange(accounts, (account) => account.id)
    const catalog = [...arranged.filter((account) => account.status === 'ACTIVE'), ...arranged.filter((account) => account.status !== 'ACTIVE')]
    return {
      initialAvailable: budget.disposableIncome(),
      rows: rowsOf(budget, catalog, transactions),
      preview: (limits) => distributionOf(budget.withLimits(limits), catalog, transactions),
    }
  }
}
