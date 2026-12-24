import type { Account } from '../domain/Account'

export interface AccountBudgetRepository {
  create(account: Account): Promise<void>
  change(id: string, update: (account: Account) => Account): Promise<Account>
  changeMany(changes: ReadonlyMap<string, (account: Account) => Account>): Promise<Account[]>
}
