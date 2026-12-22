import type { FiscalMonth } from '../../shared/domain/FiscalMonth'
import type { FinanceDb } from '../../shared/infrastructure/persistence/FinanceDb'
import { transactionFromRecord } from '../../expenses/infrastructure/expenseMapper'
import { ClosingDataChangedError, type MonthClosingPreview, type MonthClosingRepository, type MonthClosingResult } from '../domain/MonthClosingRepository'
import { budgetToRecord, openBudgetFromRecord } from './budgetMapper'
import { closingRevision } from './monthClosingSnapshot'

export class DexieMonthClosingRepository implements MonthClosingRepository {
  constructor(private readonly db: FinanceDb) {}

  async preview(period: FiscalMonth): Promise<MonthClosingPreview> {
    return this.db.transaction('r', this.db.budgets, this.db.transactions, async () => {
      const { budget, transactions } = await this.snapshot(period)
      return { period, report: budget.closingReport(transactions), pendingPayments: budget.totalPendingPayments(), revision: closingRevision(budget, transactions) }
    })
  }

  async close(period: FiscalMonth, revision: string, closedAt: Date): Promise<MonthClosingResult> {
    return this.db.transaction('rw', this.db.budgets, this.db.transactions, async () => {
      const { budget, transactions } = await this.snapshot(period)
      if (closingRevision(budget, transactions) !== revision) throw new ClosingDataChangedError()
      const { budget: closed, report } = budget.close(transactions, closedAt)
      const open = budget.openNextMonth(period.next())
      await this.db.budgets.put(budgetToRecord(closed))
      await this.db.budgets.add(budgetToRecord(open))
      return { closed, open, report }
    })
  }

  private async snapshot(period: FiscalMonth) {
    const records = await this.db.budgets.where('state').equals('OPEN').toArray()
    if (records.length !== 1 || records[0].periodKey !== period.toKey()) throw new RangeError('Expected exactly one open budget for closing')
    if (await this.db.budgets.get(period.next().toKey())) throw new RangeError('The next budget already exists')
    const expenses = await this.db.transactions.where('periodKey').equals(period.toKey()).toArray()
    return { budget: openBudgetFromRecord(records[0]), transactions: expenses.map(transactionFromRecord) }
  }
}
