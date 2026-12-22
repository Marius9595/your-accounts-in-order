import type { OpenBudget } from '../domain/OpenBudget'
import type { Transaction } from '../../expenses/domain/Transaction'
import { transactionToRecord } from '../../expenses/infrastructure/expenseMapper'
import { budgetToRecord } from './budgetMapper'

export function closingRevision(budget: OpenBudget, transactions: readonly Transaction[]): string {
  const records = transactions.map(transactionToRecord).sort((a, b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0)
  return JSON.stringify([budgetToRecord(budget), records])
}
