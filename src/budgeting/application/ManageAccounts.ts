import type { Money } from '../../shared/domain/Money'
import { Account } from '../domain/Account'
import type { AccountRepository } from '../domain/AccountRepository'
import type { AccountBudgetRepository } from './AccountBudgetRepository'

export class ManageAccounts {
  constructor(
    private readonly accounts: AccountRepository,
    private readonly accountBudget: AccountBudgetRepository,
  ) {}

  async createCapped(id: string, name: string, limit: Money): Promise<Account> {
    const account = Account.capped(id, name, limit)
    await this.accountBudget.create(account)
    return account
  }

  async rename(id: string, name: string): Promise<Account> {
    return this.accountBudget.change(id, (account) => account.rename(name))
  }

  async updateLimit(id: string, limit: Money): Promise<Account> {
    return this.accountBudget.change(id, (account) => account.withLimit(limit))
  }

  async edit(id: string, name: string, limit?: Money): Promise<Account> {
    return this.accountBudget.change(id, (account) => {
      const renamed = account.rename(name)
      return limit === undefined ? renamed : renamed.withLimit(limit)
    })
  }

  async editMany(edits: ReadonlyMap<string, { name: string; limit?: Money }>): Promise<Account[]> {
    return this.accountBudget.changeMany(new Map([...edits].map(([id, { name, limit }]) => [id, (account: Account) => {
      const renamed = account.rename(name)
      return limit === undefined ? renamed : renamed.withLimit(limit)
    }])))
  }

  async archive(id: string): Promise<Account> {
    return this.accountBudget.change(id, (account) => account.archive())
  }

  async reactivate(id: string): Promise<Account> {
    return this.accountBudget.change(id, (account) => account.reactivate())
  }

  list(): Promise<Account[]> {
    return this.accounts.list()
  }

}
