import type { Account } from '../domain/Account'
import type { AccountRepository } from '../domain/AccountRepository'

export class InMemoryAccountRepository implements AccountRepository {
  private readonly accounts = new Map<string, Account>()

  async list(): Promise<Account[]> {
    return [...this.accounts.values()]
  }

  async get(id: string): Promise<Account | null> {
    return this.accounts.get(id) ?? null
  }

  async save(account: Account): Promise<void> {
    this.accounts.set(account.id, account)
  }
}
