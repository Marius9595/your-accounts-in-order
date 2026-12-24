import type { AccountBudgetRepository } from '../application/AccountBudgetRepository'
import type { Account } from '../domain/Account'
import type { InMemoryBudgetRepository } from './InMemoryBudgetRepository'

export class InMemoryAccountBudgetRepository implements AccountBudgetRepository {
  constructor(private readonly budgets: InMemoryBudgetRepository) {}

  async create(account: Account): Promise<void> {
    this.budgets.changeAccount(account.id, () => account, true)
  }

  async change(id: string, update: (account: Account) => Account): Promise<Account> {
    return this.budgets.changeAccount(id, (account) => {
      if (!account) throw new RangeError(`Unknown account: ${id}`)
      return update(account)
    }, false)
  }

  async changeMany(changes: ReadonlyMap<string, (account: Account) => Account>): Promise<Account[]> {
    return this.budgets.changeAccounts(new Map([...changes].map(([id, update]) => [id, (account: Account | undefined) => {
      if (!account) throw new RangeError(`Unknown account: ${id}`)
      return update(account)
    }])), false)
  }
}
