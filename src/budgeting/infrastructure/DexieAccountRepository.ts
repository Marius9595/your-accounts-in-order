import type { Account } from '../domain/Account'
import type { AccountRepository } from '../domain/AccountRepository'
import type { FinanceDb } from '../../shared/infrastructure/persistence/FinanceDb'
import { accountFromRecord, accountToRecord } from './budgetMapper'

export class DexieAccountRepository implements AccountRepository {
  constructor(private readonly db: FinanceDb) {}

  async list(): Promise<Account[]> {
    const records = await this.db.accounts.toArray()
    return records.map(accountFromRecord)
  }

  async get(id: string): Promise<Account | null> {
    const record = await this.db.accounts.get(id)
    return record ? accountFromRecord(record) : null
  }

  async save(account: Account): Promise<void> {
    await this.db.accounts.put(accountToRecord(account))
  }
}
