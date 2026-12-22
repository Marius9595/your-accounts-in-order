import type { Transaction } from './Transaction'

export interface ExpenseEntryRepository {
  create(transaction: Transaction): Promise<void>
  change(id: string, update: (transaction: Transaction) => Transaction): Promise<Transaction>
  remove(id: string): Promise<void>
}
