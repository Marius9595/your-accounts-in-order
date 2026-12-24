import type { FiscalMonth } from '../../shared/domain/FiscalMonth'
import type { BudgetRepository } from '../domain/BudgetRepository'
import type { ClosedBudget } from '../domain/ClosedBudget'
import type { OpenBudget } from '../domain/OpenBudget'
import { budgetToRecord, closedBudgetFromRecord, openBudgetFromRecord } from './budgetMapper'
import { InMemoryAccountRepository } from './InMemoryAccountRepository'
import type { Account } from '../domain/Account'

export class InMemoryBudgetRepository implements BudgetRepository {
  private readonly budgets = new Map<string, import('../../shared/infrastructure/persistence/records').BudgetRecord>()
  constructor(private readonly accounts = new InMemoryAccountRepository()) {}

  changeAccount(id: string, update: (account: Account | undefined) => Account, isNew: boolean): Account {
    return this.changeAccounts(new Map([[id, update]]), isNew)[0]
  }

  changeAccounts(changes: ReadonlyMap<string, (account: Account | undefined) => Account>, isNew: boolean): Account[] {
    const records = [...this.budgets.values()].filter((record) => record.state === 'OPEN')
    if (records.length !== 1) throw new Error('Expected exactly one open budget')
    let budget = openBudgetFromRecord(records[0])
    const updatedAccounts: Account[] = []
    for (const [id, update] of changes) {
      const existing = this.accounts.findAccount(id)
      if (isNew && existing) throw new Error('Account already exists')
      const updated = update(existing)
      if (updated.id !== id || (existing && (updated.allocation.kind !== existing.allocation.kind || updated.isSavings !== existing.isSavings))) {
        throw new Error('Account identity cannot change')
      }
      budget = budget.withAccount(updated, isNew)
      updatedAccounts.push(updated)
    }
    const record = budgetToRecord(budget)
    updatedAccounts.forEach((account) => this.accounts.storeAccount(account))
    this.budgets.set(record.periodKey, record)
    return updatedAccounts
  }

  async initialize(budget: OpenBudget): Promise<void> {
    const record = budgetToRecord(budget)
    if (this.budgets.size) throw new Error('Budget data already exists')
    this.accounts.addInitialAccounts(budget.accounts)
    this.budgets.set(record.periodKey, record)
  }

  async getCurrent(): Promise<OpenBudget | null> {
    const records = [...this.budgets.values()].filter((record) => record.state === 'OPEN')
    if (records.length > 1) throw new Error('Multiple open budgets')
    return records.length === 0 ? null : openBudgetFromRecord(records[0])
  }

  async getOpen(month: FiscalMonth): Promise<OpenBudget | null> {
    return this.findOpen(month)
  }

  findOpen(month: FiscalMonth): OpenBudget | null {
    const record = this.budgets.get(month.toKey())
    return record?.state === 'OPEN' ? openBudgetFromRecord(record) : null
  }

  requireClosingBudget(month: FiscalMonth): OpenBudget {
    const open = [...this.budgets.values()].filter((record) => record.state === 'OPEN')
    if (open.length !== 1 || open[0].periodKey !== month.toKey()) throw new RangeError('Expected exactly one open budget for closing')
    if (this.budgets.has(month.next().toKey())) throw new RangeError('The next budget already exists')
    return openBudgetFromRecord(open[0])
  }

  storeClosing(closed: ClosedBudget, open: OpenBudget): void {
    this.requireClosingBudget(closed.period)
    if (!closed.period.next().equals(open.period)) throw new RangeError('Invalid next budget period')
    const closedRecord = budgetToRecord(closed)
    const openRecord = budgetToRecord(open)
    this.budgets.set(closedRecord.periodKey, closedRecord)
    this.budgets.set(openRecord.periodKey, openRecord)
  }

  async getClosed(month: FiscalMonth): Promise<ClosedBudget | null> {
    const record = this.budgets.get(month.toKey())
    return record?.state === 'CLOSED' ? closedBudgetFromRecord(record) : null
  }

  async changeOpen(month: FiscalMonth, change: (budget: OpenBudget) => OpenBudget): Promise<OpenBudget> {
    const record = this.budgets.get(month.toKey())
    if (!record || record.state !== 'OPEN') throw new RangeError(`No open budget for ${month.toKey()}`)
    const updated = change(openBudgetFromRecord(record))
    if (!updated.period.equals(month)) throw new RangeError('Budget period cannot change')
    this.budgets.set(month.toKey(), budgetToRecord(updated))
    return updated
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

}
