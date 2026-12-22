import type { FiscalMonth } from '../../shared/domain/FiscalMonth'
import type { FinanceDb } from '../../shared/infrastructure/persistence/FinanceDb'
import type { ExpenseRepository } from '../domain/ExpenseRepository'
import type { Transaction } from '../domain/Transaction'
import { transactionFromRecord, transactionToRecord } from './expenseMapper'

export class DexieExpenseRepository implements ExpenseRepository {
  constructor(private readonly db: FinanceDb) {}

  async listByPeriod(period: FiscalMonth): Promise<Transaction[]> {
    const records = await this.db.transactions.where('periodKey').equals(period.toKey()).toArray()
    return records
      .map(transactionFromRecord)
      .sort((left, right) => right.bookedAt.getTime() - left.bookedAt.getTime())
  }

  async search(query: string, accountId?: string): Promise<Transaction[]> {
    const normalized = query.trim().toLocaleLowerCase()
    const records = accountId
      ? await this.db.transactions.where('accountId').equals(accountId).toArray()
      : await this.db.transactions.toArray()
    return records
      .filter((record) => !normalized || record.description.toLocaleLowerCase().includes(normalized))
      .map(transactionFromRecord)
      .sort((left, right) => right.bookedAt.getTime() - left.bookedAt.getTime())
  }

  async get(id: string): Promise<Transaction | null> {
    const record = await this.db.transactions.get(id)
    return record ? transactionFromRecord(record) : null
  }

  async save(transaction: Transaction): Promise<void> {
    await this.db.transactions.put(transactionToRecord(transaction))
  }

  async delete(id: string): Promise<void> {
    await this.db.transactions.delete(id)
  }
}
