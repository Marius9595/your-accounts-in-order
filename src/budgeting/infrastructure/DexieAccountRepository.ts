import type { Account } from '../domain/Account'
import type { AccountRepository } from '../domain/AccountRepository'
import type { FinanceDb } from '../../shared/infrastructure/persistence/FinanceDb'
import { Account as BudgetAccount } from '../domain/Account'
import { Money } from '../../shared/domain/Money'
import type { AccountRecord } from '../../shared/infrastructure/persistence/records'

export class DexieAccountRepository implements AccountRepository {
  constructor(private readonly db: FinanceDb) {}

  async list(): Promise<Account[]> {
    const records = await this.db.accounts.toArray()
    return records.map((record) => this.fromRecord(record))
  }

  async get(id: string): Promise<Account | null> {
    const record = await this.db.accounts.get(id)
    return record ? this.fromRecord(record) : null
  }

  async save(account: Account): Promise<void> {
    await this.db.accounts.put({
      id: account.id,
      name: account.name,
      allocation: account.allocation.kind === 'CAPPED'
        ? { kind: 'CAPPED', limitCents: account.allocation.limit.cents }
        : { kind: 'RESIDUAL' },
      status: account.status,
    })
  }

  private fromRecord(record: AccountRecord): Account {
    return record.allocation.kind === 'RESIDUAL'
      ? BudgetAccount.residual(record.id, record.name)
      : BudgetAccount.capped(record.id, record.name, Money.fromCents(record.allocation.limitCents), record.status)
  }
}
