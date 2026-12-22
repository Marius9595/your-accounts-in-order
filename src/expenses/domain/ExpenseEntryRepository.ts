import type { Transaction } from './Transaction'

export interface ExpenseEntryRepository {
  create(transaction: Transaction): Promise<void>
}
