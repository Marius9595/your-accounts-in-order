import type { FiscalMonth } from '../../shared/domain/FiscalMonth'
import type { ExpenseRepository } from '../domain/ExpenseRepository'
import type { Transaction } from '../domain/Transaction'

export class InMemoryExpenseRepository implements ExpenseRepository {
  private readonly transactions = new Map<string, Transaction>()

  async listByPeriod(period: FiscalMonth): Promise<Transaction[]> {
    return this.findByPeriod(period)
  }

  findByPeriod(period: FiscalMonth): Transaction[] {
    return [...this.transactions.values()]
      .filter((transaction) => transaction.period.equals(period))
      .sort((left, right) => right.bookedAt.getTime() - left.bookedAt.getTime())
  }

  async search(query: string, accountId?: string): Promise<Transaction[]> {
    const normalized = query.trim().toLocaleLowerCase()
    return [...this.transactions.values()]
      .filter((transaction) => !accountId || transaction.accountId === accountId)
      .filter((transaction) => !normalized || transaction.description.toLocaleLowerCase().includes(normalized))
      .sort((left, right) => right.bookedAt.getTime() - left.bookedAt.getTime())
  }

  async get(id: string): Promise<Transaction | null> {
    return this.transactions.get(id) ?? null
  }

  async save(transaction: Transaction): Promise<void> {
    this.transactions.set(transaction.id, transaction)
  }

  insert(transaction: Transaction): void {
    if (this.transactions.has(transaction.id)) throw new RangeError('Expense identifier already exists')
    this.transactions.set(transaction.id, transaction)
  }

  find(id: string): Transaction | undefined {
    return this.transactions.get(id)
  }

  replace(transaction: Transaction): void {
    this.transactions.set(transaction.id, transaction)
  }

  remove(id: string): void {
    this.transactions.delete(id)
  }

  async delete(id: string): Promise<void> {
    this.transactions.delete(id)
  }
}
