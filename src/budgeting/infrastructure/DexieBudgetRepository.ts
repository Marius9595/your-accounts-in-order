import type { FiscalMonth } from '../../shared/domain/FiscalMonth'
import { FinanceDb } from '../../shared/infrastructure/persistence/FinanceDb'
import type { BudgetRepository } from '../domain/BudgetRepository'
import type { ClosedBudget } from '../domain/ClosedBudget'
import type { OpenBudget } from '../domain/OpenBudget'
import { budgetToRecord, closedBudgetFromRecord, openBudgetFromRecord } from './budgetMapper'

export class DexieBudgetRepository implements BudgetRepository {
  constructor(private readonly db: FinanceDb) {}

  async initialize(budget: OpenBudget): Promise<void> {
    const record = budgetToRecord(budget)
    await this.db.transaction('rw', this.db.budgets, this.db.accounts, async () => {
      if (await this.db.budgets.count() || await this.db.accounts.count()) {
        throw new Error('Budget data already exists')
      }
      await this.db.budgets.add(record)
      await this.db.accounts.bulkAdd(record.accounts)
    })
  }

  async getCurrent(): Promise<OpenBudget | null> {
    const records = await this.db.budgets.where('state').equals('OPEN').toArray()
    if (records.length > 1) throw new Error('Multiple open budgets')
    return records.length === 0 ? null : openBudgetFromRecord(records[0])
  }

  async getOpen(month: FiscalMonth): Promise<OpenBudget | null> {
    const record = await this.db.budgets.get(month.toKey())
    return record?.state === 'OPEN' ? openBudgetFromRecord(record) : null
  }

  async getClosed(month: FiscalMonth): Promise<ClosedBudget | null> {
    const record = await this.db.budgets.get(month.toKey())
    return record?.state === 'CLOSED' ? closedBudgetFromRecord(record) : null
  }

  async changeOpen(month: FiscalMonth, change: (budget: OpenBudget) => OpenBudget): Promise<OpenBudget> {
    return this.db.transaction('rw', this.db.budgets, async () => {
      const record = await this.db.budgets.get(month.toKey())
      if (!record || record.state !== 'OPEN') throw new RangeError(`No open budget for ${month.toKey()}`)
      const updated = change(openBudgetFromRecord(record))
      if (!updated.period.equals(month)) throw new RangeError('Budget period cannot change')
      await this.db.budgets.put(budgetToRecord(updated))
      return updated
    })
  }

  async saveOpen(budget: OpenBudget): Promise<void> {
    await this.db.budgets.put(budgetToRecord(budget))
  }

  async saveClosed(budget: ClosedBudget): Promise<void> {
    await this.db.budgets.put(budgetToRecord(budget))
  }

  async listClosed(): Promise<ClosedBudget[]> {
    const records = await this.db.budgets.where('state').equals('CLOSED').toArray()
    return records.map(closedBudgetFromRecord)
  }

  async closeMonth(closed: ClosedBudget, open: OpenBudget): Promise<void> {
    await this.db.transaction('rw', this.db.budgets, async () => {
      await this.db.budgets.put(budgetToRecord(closed))
      await this.db.budgets.put(budgetToRecord(open))
    })
  }
}
