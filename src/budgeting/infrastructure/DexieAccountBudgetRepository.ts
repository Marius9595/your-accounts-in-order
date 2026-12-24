import type { FinanceDb } from '../../shared/infrastructure/persistence/FinanceDb'
import type { AccountBudgetRepository } from '../application/AccountBudgetRepository'
import type { Account } from '../domain/Account'
import { accountFromRecord, accountToRecord, budgetToRecord, openBudgetFromRecord } from './budgetMapper'

export class DexieAccountBudgetRepository implements AccountBudgetRepository {
  constructor(private readonly db: FinanceDb) {}

  async create(account: Account): Promise<void> {
    await this.write(account.id, () => account, true)
  }

  async change(id: string, update: (account: Account) => Account): Promise<Account> {
    return this.write(id, (account) => {
      if (!account) throw new RangeError(`Unknown account: ${id}`)
      return update(account)
    }, false)
  }

  async changeMany(changes: ReadonlyMap<string, (account: Account) => Account>): Promise<Account[]> {
    return this.db.transaction('rw', this.db.accounts, this.db.budgets, async () => {
      const budgets = await this.db.budgets.where('state').equals('OPEN').toArray()
      if (budgets.length !== 1) throw new Error('Expected exactly one open budget')
      let budget = openBudgetFromRecord(budgets[0])
      const updatedAccounts: Account[] = []
      for (const [id, update] of changes) {
        const stored = await this.db.accounts.get(id)
        if (!stored) throw new RangeError(`Unknown account: ${id}`)
        const existing = accountFromRecord(stored)
        const updated = update(existing)
        if (updated.id !== id || updated.allocation.kind !== existing.allocation.kind || updated.isSavings !== existing.isSavings) {
          throw new Error('Account identity cannot change')
        }
        budget = budget.withAccount(updated, false)
        updatedAccounts.push(updated)
      }
      await this.db.accounts.bulkPut(updatedAccounts.map(accountToRecord))
      await this.db.budgets.put(budgetToRecord(budget))
      return updatedAccounts
    })
  }

  private async write(id: string, update: (account: Account | undefined) => Account, isNew: boolean): Promise<Account> {
    return this.db.transaction('rw', this.db.accounts, this.db.budgets, async () => {
      const budgets = await this.db.budgets.where('state').equals('OPEN').toArray()
      if (budgets.length !== 1) throw new Error('Expected exactly one open budget')
      const stored = await this.db.accounts.get(id)
      if (isNew && stored) throw new Error('Account already exists')
      const existing = stored ? accountFromRecord(stored) : undefined
      const updated = update(existing)
      if (updated.id !== id || (existing && (updated.allocation.kind !== existing.allocation.kind || updated.isSavings !== existing.isSavings))) {
        throw new Error('Account identity cannot change')
      }
      const budget = openBudgetFromRecord(budgets[0]).withAccount(updated, isNew)
      await this.db.accounts.put(accountToRecord(updated))
      await this.db.budgets.put(budgetToRecord(budget))
      return updated
    })
  }
}
