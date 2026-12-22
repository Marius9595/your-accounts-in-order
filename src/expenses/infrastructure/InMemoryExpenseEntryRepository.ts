import type { InMemoryBudgetRepository } from '../../budgeting/infrastructure/InMemoryBudgetRepository'
import type { ExpenseEntryRepository } from '../domain/ExpenseEntryRepository'
import type { Transaction } from '../domain/Transaction'
import type { InMemoryExpenseRepository } from './InMemoryExpenseRepository'

export class InMemoryExpenseEntryRepository implements ExpenseEntryRepository {
  constructor(
    private readonly budgets: InMemoryBudgetRepository,
    private readonly expenses: InMemoryExpenseRepository,
  ) {}

  async create(transaction: Transaction): Promise<void> {
    const budget = this.budgets.findOpen(transaction.period)
    if (!budget) throw new RangeError('Expense requires an open budget')
    if (!budget.accounts.some((account) => account.id === transaction.accountId && account.status === 'ACTIVE')) {
      throw new RangeError('Expense requires an active budget account')
    }
    this.expenses.insert(transaction)
  }

  async change(id: string, update: (transaction: Transaction) => Transaction): Promise<Transaction> {
    const current = this.expenses.find(id)
    if (!current) throw new RangeError(`Unknown transaction: ${id}`)
    const budget = this.budgets.findOpen(current.period)
    if (!budget) throw new RangeError('Expense requires an open budget')
    const updated = update(current)
    if (updated.id !== id || !updated.period.equals(current.period)) throw new RangeError('Expense identity and period cannot change')
    if (updated.accountId !== current.accountId && !budget.accounts.some((account) => account.id === updated.accountId && account.status === 'ACTIVE')) {
      throw new RangeError('Expense requires an active budget account')
    }
    this.expenses.replace(updated)
    return updated
  }

  async remove(id: string): Promise<void> {
    const current = this.expenses.find(id)
    if (!current) throw new RangeError(`Unknown transaction: ${id}`)
    if (!this.budgets.findOpen(current.period)) throw new RangeError('Expense requires an open budget')
    this.expenses.remove(id)
  }
}
