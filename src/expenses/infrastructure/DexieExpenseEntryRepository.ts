import type { FinanceDb } from '../../shared/infrastructure/persistence/FinanceDb'
import type { ExpenseEntryRepository } from '../domain/ExpenseEntryRepository'
import type { Transaction } from '../domain/Transaction'
import { transactionToRecord } from './expenseMapper'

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
}
