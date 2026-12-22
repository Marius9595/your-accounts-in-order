import type { FiscalMonth } from '../../shared/domain/FiscalMonth'
import type { Transaction } from './Transaction'

export interface ExpenseRepository {
  listByPeriod(period: FiscalMonth): Promise<Transaction[]>
  search(query: string, accountId?: string): Promise<Transaction[]>
  get(id: string): Promise<Transaction | null>
  save(transaction: Transaction): Promise<void>
  delete(id: string): Promise<void>
}
