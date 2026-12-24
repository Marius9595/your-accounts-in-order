import type { Account } from '../../budgeting/domain/Account'
import type { AccountRepository } from '../../budgeting/domain/AccountRepository'
import type { BudgetRepository } from '../../budgeting/domain/BudgetRepository'
import { Money } from '../../shared/domain/Money'
import type { ExpenseRepository } from '../domain/ExpenseRepository'
import type { Transaction } from '../domain/Transaction'

export interface LedgerEntry { transaction: Transaction; accountName: string | null; editable: boolean }

export interface ExpenseLedger {
  accounts: Account[]
  entries: LedgerEntry[]
  total: Money
  days: { date: string; total: Money; entries: LedgerEntry[] }[]
}

function groupByDay(entries: readonly LedgerEntry[]): ExpenseLedger['days'] {
  const days = new Map<string, LedgerEntry[]>()
  for (const entry of entries) {
    const date = entry.transaction.bookedAt.toISOString().slice(0, 10)
    days.set(date, [...(days.get(date) ?? []), entry])
  }
  return [...days].map(([date, items]) => ({ date, total: sum(items), entries: items }))
}

function sum(entries: readonly LedgerEntry[]): Money {
  return entries.reduce((total, entry) => total.add(entry.transaction.amount), Money.zero())
}

export class GetExpenseLedger {
  constructor(
    private readonly budgets: BudgetRepository,
    private readonly accounts: AccountRepository,
    private readonly expenses: ExpenseRepository,
  ) {}

  async execute(query: string, accountId: string | undefined, scope: 'current' | 'all'): Promise<ExpenseLedger> {
    const [current, closed, accounts, transactions] = await Promise.all([
      this.budgets.getCurrent(),
      this.budgets.listClosed(),
      this.accounts.list(),
      this.expenses.search(query, accountId),
    ])
    const budgets = current ? [current, ...closed] : closed
    const entries = transactions
      .filter((transaction) => scope === 'all' || (current !== null && transaction.period.equals(current.period)))
      .map((transaction) => {
        const budget = budgets.find((candidate) => candidate.period.equals(transaction.period))
        return {
          transaction,
          accountName: budget?.accounts.find((account) => account.id === transaction.accountId)?.name ?? null,
          editable: current !== null && transaction.period.equals(current.period),
        }
      })
    return { accounts, entries, total: sum(entries), days: groupByDay(entries) }
  }
}
