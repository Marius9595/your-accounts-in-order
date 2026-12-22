import type { FiscalMonth } from '../../shared/domain/FiscalMonth'
import type { ExpenseRepository } from '../domain/ExpenseRepository'
import type { Transaction } from '../domain/Transaction'

export class SearchExpenses {
  constructor(private readonly expenses: ExpenseRepository) {}

  execute(query: string, accountId?: string): Promise<Transaction[]> {
    return this.expenses.search(query, accountId)
  }

  listByPeriod(period: FiscalMonth): Promise<Transaction[]> {
    return this.expenses.listByPeriod(period)
  }
}
