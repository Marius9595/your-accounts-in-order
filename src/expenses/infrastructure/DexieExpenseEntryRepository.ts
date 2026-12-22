import type { FinanceDb } from '../../shared/infrastructure/persistence/FinanceDb'
import type { ExpenseEntryRepository } from '../domain/ExpenseEntryRepository'
import type { Transaction } from '../domain/Transaction'
import { transactionFromRecord, transactionToRecord } from './expenseMapper'

export class DexieExpenseEntryRepository implements ExpenseEntryRepository {
  constructor(private readonly db: FinanceDb) {}

  async create(transaction: Transaction): Promise<void> {
    await this.db.transaction('rw', this.db.budgets, this.db.transactions, async () => {
      const budget = await this.db.budgets.get(transaction.period.toKey())
      if (!budget || budget.state !== 'OPEN') throw new RangeError('Expense requires an open budget')
      if (!budget.accounts.some((account) => account.id === transaction.accountId && account.status === 'ACTIVE')) {
        throw new RangeError('Expense requires an active budget account')
      }
      if (await this.db.transactions.get(transaction.id)) throw new RangeError('Expense identifier already exists')
      await this.db.transactions.add(transactionToRecord(transaction))
    })
  }

  async change(id: string, update: (transaction: Transaction) => Transaction): Promise<Transaction> {
    return this.db.transaction('rw', this.db.budgets, this.db.transactions, async () => {
      const record = await this.db.transactions.get(id)
      if (!record) throw new RangeError(`Unknown transaction: ${id}`)
      const budget = await this.db.budgets.get(record.periodKey)
      if (!budget || budget.state !== 'OPEN') throw new RangeError('Expense requires an open budget')
      const current = transactionFromRecord(record)
      const updated = update(current)
      if (updated.id !== id || !updated.period.equals(current.period)) throw new RangeError('Expense identity and period cannot change')
      if (updated.accountId !== current.accountId && !budget.accounts.some((account) => account.id === updated.accountId && account.status === 'ACTIVE')) {
        throw new RangeError('Expense requires an active budget account')
      }
      await this.db.transactions.put(transactionToRecord(updated))
      return updated
    })
  }

  async remove(id: string): Promise<void> {
    await this.db.transaction('rw', this.db.budgets, this.db.transactions, async () => {
      const record = await this.db.transactions.get(id)
      if (!record) throw new RangeError(`Unknown transaction: ${id}`)
      const budget = await this.db.budgets.get(record.periodKey)
      if (!budget || budget.state !== 'OPEN') throw new RangeError('Expense requires an open budget')
      await this.db.transactions.delete(id)
    })
  }
}
