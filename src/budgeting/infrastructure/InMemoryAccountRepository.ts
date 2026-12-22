import type { Account } from '../domain/Account'
import type { AccountRepository } from '../domain/AccountRepository'

export class InMemoryAccountRepository implements AccountRepository {
  private readonly accounts = new Map<string, Account>()

  findAccount(id: string): Account | undefined {
    return this.accounts.get(id)
  }

  storeAccount(account: Account): void {
    this.accounts.set(account.id, account)
  }

  addInitialAccounts(accounts: readonly Account[]): void {
    if (this.accounts.size) throw new Error('Budget data already exists')
    if (new Set(accounts.map((account) => account.id)).size !== accounts.length) {
      throw new Error('Duplicate account identifier')
    }
    for (const account of accounts) this.accounts.set(account.id, account)
  }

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
