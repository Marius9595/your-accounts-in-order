import type { FiscalMonth } from '../../shared/domain/FiscalMonth'
import type { BudgetRepository } from '../domain/BudgetRepository'
import type { ClosedBudget } from '../domain/ClosedBudget'
import type { OpenBudget } from '../domain/OpenBudget'
import { budgetToRecord, closedBudgetFromRecord, openBudgetFromRecord } from './budgetMapper'

export class InMemoryBudgetRepository implements BudgetRepository {
  private readonly budgets = new Map<string, import('../../shared/infrastructure/persistence/records').BudgetRecord>()

  async getCurrent(): Promise<OpenBudget | null> {
    const records = [...this.budgets.values()].filter((record) => record.state === 'OPEN')
    if (records.length > 1) throw new Error('Multiple open budgets')
    return records.length === 0 ? null : openBudgetFromRecord(records[0])
  }

  async getOpen(month: FiscalMonth): Promise<OpenBudget | null> {
    const record = this.budgets.get(month.toKey())
    return record?.state === 'OPEN' ? openBudgetFromRecord(record) : null
  }

  async getClosed(month: FiscalMonth): Promise<ClosedBudget | null> {
    const record = this.budgets.get(month.toKey())
    return record?.state === 'CLOSED' ? closedBudgetFromRecord(record) : null
  }

  async saveOpen(budget: OpenBudget): Promise<void> {
    this.budgets.set(budget.period.toKey(), budgetToRecord(budget))
  }

  async saveClosed(budget: ClosedBudget): Promise<void> {
    this.budgets.set(budget.period.toKey(), budgetToRecord(budget))
  }

  async listClosed(): Promise<ClosedBudget[]> {
    return [...this.budgets.values()]
      .filter((record) => record.state === 'CLOSED')
      .map(closedBudgetFromRecord)
  }

  async closeMonth(closed: ClosedBudget, open: OpenBudget): Promise<void> {
    this.budgets.set(closed.period.toKey(), budgetToRecord(closed))
    this.budgets.set(open.period.toKey(), budgetToRecord(open))
  }
}
