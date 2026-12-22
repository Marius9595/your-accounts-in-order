import type { Money } from '../../shared/domain/Money'
import { Account } from '../domain/Account'
import type { AccountRepository } from '../domain/AccountRepository'

export class ManageAccounts {
  constructor(private readonly accounts: AccountRepository) {}

  async createCapped(id: string, name: string, limit: Money): Promise<Account> {
    const account = Account.capped(id, name, limit)
    await this.accounts.save(account)
    return account
  }

  async rename(id: string, name: string): Promise<Account> {
    const account = await this.requireAccount(id)
    const renamed = account.rename(name)
    await this.accounts.save(renamed)
    return renamed
  }

  async updateLimit(id: string, limit: Money): Promise<Account> {
    const account = await this.requireAccount(id)
    const updated = account.withLimit(limit)
    await this.accounts.save(updated)
    return updated
  }

  async archive(id: string): Promise<Account> {
    const account = await this.requireAccount(id)
    const archived = account.archive()
    await this.accounts.save(archived)
    return archived
  }

  async reactivate(id: string): Promise<Account> {
    const account = await this.requireAccount(id)
    const reactivated = account.reactivate()
    await this.accounts.save(reactivated)
    return reactivated
  }

  list(): Promise<Account[]> {
    return this.accounts.list()
  }

  private async requireAccount(id: string): Promise<Account> {
    const account = await this.accounts.get(id)
    if (!account) throw new RangeError(`Unknown account: ${id}`)
    return account
  }
}
