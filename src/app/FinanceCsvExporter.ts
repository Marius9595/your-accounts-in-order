import { monthlySummary } from '../budgeting/application/MonthlySummary'
import { closedBudgetFromRecord, openBudgetFromRecord } from '../budgeting/infrastructure/budgetMapper'
import { transactionFromRecord } from '../expenses/infrastructure/expenseMapper'
import type { BackupStore } from '../shared/infrastructure/backup/BackupStore'
import { toCsv } from '../shared/infrastructure/backup/CsvExporter'
import { validateBackup } from './validateBackup'

export interface CsvLabels {
  period: string
  date: string
  transactionId: string
  accountId: string
  account: string
  description: string
  amount: string
  state: string
  income: string
  fixed: string
  paid: string
  pending: string
  expenses: string
  available: string
  closedAt: string
  open: string
  closed: string
}

export class FinanceCsvExporter {
  constructor(private readonly store: BackupStore) {}

  async expenses(locale: 'es' | 'en', labels: CsvLabels): Promise<string> {
    const data = await this.store.read()
    validateBackup(data)
    const budgets = new Map(data.budgets.map((budget) => [budget.periodKey, budget]))
    const rows = [...data.transactions]
      .sort((a, b) => a.bookedAtIso.localeCompare(b.bookedAtIso) || a.id.localeCompare(b.id))
      .map((record) => {
        const transaction = transactionFromRecord(record)
        const account = budgets.get(record.periodKey)?.accounts.find((item) => item.id === record.accountId)
        if (!account) throw new RangeError('Expense account is missing from its budget')
        return [record.periodKey, record.bookedAtIso.slice(0, 10), transaction.id, account.id, account.name, record.description, transaction.amount]
      })
    return toCsv([labels.period, labels.date, labels.transactionId, labels.accountId, labels.account, labels.description, labels.amount], rows, locale)
  }

  async summaries(locale: 'es' | 'en', labels: CsvLabels): Promise<string> {
    const data = await this.store.read()
    validateBackup(data)
    const transactions = data.transactions.map(transactionFromRecord)
    const rows = [...data.budgets]
      .sort((a, b) => a.periodKey.localeCompare(b.periodKey))
      .map((record) => {
        const budget = record.state === 'OPEN' ? openBudgetFromRecord(record) : closedBudgetFromRecord(record)
        const result = monthlySummary(budget, transactions.filter((item) => item.period.equals(budget.period)))
        return [record.periodKey, record.state === 'OPEN' ? labels.open : labels.closed, result.income, result.fixed,
          result.paid, result.pending, result.expenses, result.available, record.closedAtIso ?? '']
      })
    return toCsv([labels.period, labels.state, labels.income, labels.fixed, labels.paid, labels.pending,
      labels.expenses, labels.available, labels.closedAt], rows, locale)
  }
}
